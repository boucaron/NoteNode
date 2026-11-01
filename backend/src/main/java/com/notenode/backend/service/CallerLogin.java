package com.notenode.backend.service;

import java.util.LinkedHashMap;
import java.util.Map;

import com.notenode.backend.exception.UnauthorizedException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 1 of this row's seven opening questions -
 * "Ok great login"): the ONE reading of WHO A CALLER IS that the version-restore path uses, for the name it stores in
 * {@code note_restore.restored_by} and {@code note.last_changed_by}.
 *
 * THE RULE, which is not a new rule. {@code controller/AuthController} has spelled it since the login piece and its
 * own {@code UserIdentityResponse} header carries the same two claims: {@code login} is the token's
 * {@code preferred_username}, falling back to its {@code sub} when the token names no preferred username. Keycloak
 * writes {@code preferred_username} for a user and for a client's service account; {@code sub} is the identifier every
 * token carries. So there is no third name here, nothing is derived, split, looked up in a database or copied from
 * another claim, and an account with no profile still answers something - which is the point of the fallback.
 *
 * THE MEASURED LIMIT OF IT, carried from that file's own reading of 2026-10-25 on this realm: the access token handed
 * to the machine identity the shape and smoke scripts use carries {@code preferred_username}, {@code sub},
 * {@code email_verified}, {@code realm_access}, {@code resource_access}, {@code iss}, {@code aud}, {@code azp},
 * {@code exp}, {@code iat}, {@code jti}, {@code typ}, {@code scope} and {@code acr} - and NO {@code given_name}, NO
 * {@code family_name}, NO {@code name} and NO {@code email}. What is read here is only the two claims that reading
 * says are always present, for that reason: a name built out of claims a token may not carry would be a column that
 * is quietly empty half the time.
 *
 * WHY THIS FILE EXISTS BESIDE THAT ONE AND DOES NOT SIMPLY CALL IT. The who this row records has to be read at the
 * moment of a WRITE, inside the service that performs it; {@code AuthController} reads it for its own two GETs. The
 * claim-merging half of {@code AuthController} ({@code claimsOf}) and this file's are deliberately the same shape -
 * id token first, the login path's userinfo overriding it - so the two cannot disagree about who somebody is. Folding
 * them into one helper is a refactor of shipped code, and section 3 of the plan forbids a refactor travelling with a
 * feature. It belongs to row 10 ({@code P5.1}, ownership arriving for every table at once), where the name stops
 * being information and starts carrying a decision, and a rule that must be carried once is a rule that must live in
 * one place. That is named here rather than being done without your word.
 *
 * WHAT IT ANSWERS WHEN THERE IS NO NAME: {@code null}, and the caller of it refuses. A name-less caller is not a
 * caller this row may write a record for - {@code note_restore.restored_by} is NOT NULL precisely because a restore
 * event with no name is not a record - so {@link NoteVersionRestoreService} answers 401 with its own sentence instead
 * of storing an empty one. The gate in front of every address of this application except {@code /login/**} (row 9,
 * {@code config/SecurityConfig}) means a request that gets as far as a write is authenticated; this is about what the
 * credentials SAY, not about whether they were accepted.
 *
 * THE 255 IS A COLUMN'S LENGTH AND IT IS ENFORCED HERE, not left to the database to complain about: the column is
 * {@code varchar(255)} in {@code setup/sql/p5_19_restoreVersionWhoAndWhen.SQL}, and a claim longer than that is
 * answered {@code null} with a warning naming its length. Truncating it would invent a name the caller never used,
 * and inventing a name is the one thing a who-column may not do.
 */
public final class CallerLogin {

    private static final Logger LOGGER = LoggerFactory.getLogger(CallerLogin.class);

    /** The claim Keycloak spells the user's own name with. */
    static final String PREFERRED_USERNAME = "preferred_username";

    /** The identifier every token carries, and the fallback when no name is spelled. */
    static final String SUBJECT = "sub";

    /** The width of {@code note_restore.restored_by} and {@code note.last_changed_by}. */
    static final int MAX_NAME_LENGTH = 255;

    private CallerLogin() {
        // Nothing to build: this is one reading, written once, not an object.
    }

    /**
     * The name to store, or {@code null} when the credentials name none usable one.
     *
     * @param authentication what the filter chain put on the request, or {@code null} when nothing was authenticated
     * @return {@code preferred_username}, else {@code sub}, else {@code null}
     */
    public static String loginOf(Authentication authentication) {
        Map<String, Object> claims = claimsOf(authentication);

        String preferred = textClaim(claims, PREFERRED_USERNAME);
        if (preferred != null) {
            return withinColumn(preferred);
        }
        return withinColumn(textClaim(claims, SUBJECT));
    }

    /**
     * The refusal half, in the same one place: a write that cannot name its caller does not happen.
     *
     * WHY IT LIVES HERE AND NOT IN EACH SERVICE. Every write of both tables now stores a name
     * (`note.last_changed_by`, `notenode.last_changed_by`, `note_restore.restored_by`), and a name that cannot be read
     * must be refused the same way every time rather than sentence by sentence - the way
     * {@code service/RevisionGuard} says "no counter" once for eight writes instead of eight times. It throws
     * {@link UnauthorizedException}, which {@code web/ApiProblemAdvice} maps to 401 in this application's one error
     * shape, so the caller reads a refusal with a sentence rather than an empty write with an empty name.
     *
     * THE SENTENCE, spelled because it is what a user sees: "A note save records who made it: the credentials this
     * request arrived with name no user." - the same shape {@code RevisionGuard.required} writes for a missing counter,
     * and the same one {@code NoteVersionRestoreService} has answered since `P5.4` (its subject is "version" and its
     * action "restore", which lands on the sentence its own tests pin).
     *
     * @param name    what {@link #loginOf(Authentication)} read, or {@code null} when it read nothing usable
     * @param subject "note" or "folder" - the thing being written
     * @param action  "create", "save", "rename", "move", "delete", "restore" or "version restore"
     * @return the name, when there is one
     * @throws UnauthorizedException when there is none (401)
     */
    public static String requireName(String name, String subject, String action) {
        if (name == null || name.isBlank()) {
            LOGGER.warn("Refusing a {} {}: the credentials this request arrived with name no user, and a write of "
                    + "this application records who made it.", subject, action);
            throw new UnauthorizedException("A " + subject + " " + action + " records who made it: the credentials "
                    + "this request arrived with name no user.");
        }
        return name;
    }

    /**
     * The claims this caller arrived with, in the same merging order {@code AuthController.claimsOf} uses: the ID
     * token's claims first, then - overriding, the way that file does it - the userinfo the login path fetched. Two
     * principals reach this application: the browser's login (an {@code OidcUser}) and a bearer token (a {@code Jwt}),
     * and both are read here so the name a record carries does not depend on which route the caller came by.
     */
    static Map<String, Object> claimsOf(Authentication authentication) {
        if (authentication == null) {
            return Map.of();
        }

        Object principal = authentication.getPrincipal();

        if (principal instanceof OidcUser oidcUser) {
            Map<String, Object> merged = new LinkedHashMap<>();
            if (oidcUser.getIdToken() != null) {
                merged.putAll(oidcUser.getIdToken().getClaims());
            }
            if (oidcUser.getUserInfo() != null) {
                merged.putAll(oidcUser.getUserInfo().getClaims());
            }
            return merged;
        }

        if (principal instanceof Jwt jwt) {
            return jwt.getClaims();
        }

        return Map.of();
    }

    /** A claim read as the text it is: absent, empty or blank counts as not said. */
    private static String textClaim(Map<String, Object> claims, String key) {
        Object value = claims.get(key);

        if (value == null) {
            return null;
        }

        String text = String.valueOf(value).trim();
        return text.isEmpty() ? null : text;
    }

    /** The column's own limit, refused rather than shortened - see this file's header on the 255. */
    private static String withinColumn(String name) {
        if (name == null) {
            return null;
        }

        if (name.length() > MAX_NAME_LENGTH) {
            LOGGER.warn("Refusing to record a caller: the name the credentials carry is {} characters long and the "
                    + "column holds {}.", name.length(), MAX_NAME_LENGTH);
            return null;
        }

        return name;
    }
}

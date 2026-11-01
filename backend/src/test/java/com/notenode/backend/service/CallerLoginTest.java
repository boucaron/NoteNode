package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.notenode.backend.exception.UnauthorizedException;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/*
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 1 of this row's seven opening questions -
 * "Ok great login"): the ONE name this application stores for a caller, pinned as data.
 *
 * These rows witness the MVC-free half only: what a name IS, read out of claims that are already in the room. They do
 * NOT prove that Keycloak issues any of them, that a token was accepted, or that a name landed in a database row. The
 * claims below are hand-built - the same way `controller/AuthControllerTest` builds its two principals - and the two
 * principals this application really meets are the two built here: the browser's login (an `OidcUser`) and a bearer
 * token (a `Jwt`).
 *
 * WHAT IS PINNED, and none of it invented by this file: `preferred_username` wins; `sub` is the fallback and not an
 * extra name; an empty or blank claim is the same as no claim; the merging order is the one `AuthController.claimsOf`
 * uses, so the two readings cannot disagree about who somebody is; a claim with no name at all answers null, which its
 * caller answers as a refusal; and a name wider than the column that would hold it is refused rather than cut down.
 *
 * THE REFUSAL HALF, ADDED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 4 - ALL THE CASES): the rows at
 * the end of this file are the first rows of this file that ever CALL `requireName`, the method this piece added to
 * stand in front of all ten writes of both tables. They pin that it hands the name back untouched when there is one,
 * that it refuses null and a blank name the same way, and that the sentence it throws is built out of the subject and
 * the action it is handed - eleven sentences, one per write, each typed out here in full because a user reads them.
 * THE ONE THIS FILE EXISTS TO PIN: the version-restore sentence, which `NoteVersionRestoreService` used to write in its
 * own four lines and now asks THIS place to write - the wording did not move, only the place it is written in, and the
 * two rows that already read it (`NoteVersionRestoreServiceTest`, `NoteVersionRestoreControllerTest`) were not touched
 * for this piece. What these rows cannot prove: what a running backend answers with these sentences, which is a live
 * reading, and whether any service actually calls this method before its counter or its write, which is what
 * `NoteServiceTest` and `NoteNodeServiceTest` pin.
 */
class CallerLoginTest {

    private static final Instant NOW = Instant.parse("2026-10-30T13:00:00Z");
    private static final Instant LATER = Instant.parse("2026-10-30T14:00:00Z");

    private static Map<String, Object> claims(Object... pairs) {
        Map<String, Object> claims = new LinkedHashMap<>();
        for (int i = 0; i + 1 < pairs.length; i += 2) {
            claims.put((String) pairs[i], pairs[i + 1]);
        }
        return claims;
    }

    private static JwtAuthenticationToken bearer(Map<String, Object> tokenClaims) {
        Jwt jwt = new Jwt("signed-value-not-parsed-here", NOW, LATER,
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims);
        return new JwtAuthenticationToken(jwt, List.of());
    }

    private static OAuth2AuthenticationToken login(Map<String, Object> idTokenClaims,
            Map<String, Object> userInfoClaims) {
        OidcIdToken idToken = new OidcIdToken("id-token-value-not-parsed-here", NOW, LATER, idTokenClaims);
        DefaultOidcUser user = userInfoClaims == null
                ? new DefaultOidcUser(List.of(), idToken)
                : new DefaultOidcUser(List.of(), idToken, new OidcUserInfo(userInfoClaims));
        return new OAuth2AuthenticationToken(user, List.of(), "notenode");
    }

    @Test
    void preferredUsernameIsTheNameOfTheCaller() {
        assertEquals("notenodedemo", CallerLogin.loginOf(bearer(claims(
                "sub", "11111111-1111-1111-1111-111111111111",
                "preferred_username", "notenodedemo"))));
    }

    @Test
    void aServiceAccountCarriesANameTooBecauseKeycloakWritesPreferredUsernameForItAsWell() {
        assertEquals("notenode_backend", CallerLogin.loginOf(bearer(claims(
                "sub", "22222222-2222-2222-2222-222222222222",
                "preferred_username", "notenode_backend"))));
    }

    @Test
    void theSubjectIsTheFallbackAndNotASecondName() {
        assertEquals("22222222-2222-2222-2222-222222222222", CallerLogin.loginOf(bearer(claims(
                "sub", "22222222-2222-2222-2222-222222222222"))));
    }

    @Test
    void aBlankPreferredUsernameIsTheSameAsNoNameAndFallsBackToTheSubject() {
        assertEquals("33333333", CallerLogin.loginOf(bearer(claims(
                "sub", "33333333",
                "preferred_username", "   "))));
    }

    @Test
    void aTokenNamingNeitherHasNoNameAtAll() {
        assertNull(CallerLogin.loginOf(bearer(claims("email_verified", Boolean.TRUE))));
    }

    @Test
    void theLoginPrincipalIsReadByTheSameRuleAsABearerToken() {
        assertEquals("notenodedemo", CallerLogin.loginOf(login(claims(
                "sub", "44444444-4444-4444-4444-444444444444",
                "preferred_username", "notenodedemo"), null)));
    }

    @Test
    void theUserinfoOverridesTheIdTokenTheSameWayAuthControllerMergesThem() {
        // The order `AuthController.claimsOf` measures and documents: ID token first, then the userinfo the login
        // fetched, written over it. Pinned here so the two readings of one caller answer the SAME name.
        assertEquals("from-userinfo", CallerLogin.loginOf(login(
                claims("sub", "55555555", "preferred_username", "from-id-token"),
                claims("preferred_username", "from-userinfo"))));
    }

    @Test
    void nothingAuthenticatedAtAllHasNoName() {
        assertNull(CallerLogin.loginOf(null));
    }

    /**
     * THE SHAPE THE FOLD TOOK APART, MEASURED (2026-11-01, P5.1 row 2, docs/P5.1-PLAN.md section 3.7 Q9). `AuthController.claimsOf`
     * carried a third branch - an `Authentication` that IS a `JwtAuthenticationToken` whose principal is not the token -
     * and this file did not have it. A scratch probe over the three ways that class is built (two-argument; three-argument
     * naming a claim the token carries; three-argument naming a claim it does not) answered the same thing every time:
     * `getPrincipal()` is the `Jwt` itself and `instanceof Jwt` is true (`C:/msys64/tmp/p6_r24_probe.txt`), so the shape
     * lands on the bearer branch and the extra branch was unreachable code - proved a second way by a scratch run with
     * that branch deleted from `CallerLogin.claimsOf`, which answered 17 tests / 0 failures
     * (`C:/msys64/tmp/p6_r23_scratch_nobranch.txt`). The row stays as the pin of what the ONE helper answers for a bearer
     * authentication built all three ways, because "the fold narrowed nothing" has to be an answer this file can read
     * rather than a sentence beside it.
     */
    @Test
    void aBearerAuthenticationIsReadTheSameWayWhicheverConstructorBuiltIt() {
        Jwt carryingTheName = new Jwt("signed-value-not-parsed-here", NOW, LATER,
                Map.of("alg", "RS256"),
                claims("sub", "88888888-8888-8888-8888-888888888888", "preferred_username", "notenodeallowed"));

        assertEquals("notenodeallowed", CallerLogin.loginOf(new JwtAuthenticationToken(carryingTheName, List.of())));
        assertEquals("notenodeallowed",
                CallerLogin.loginOf(new JwtAuthenticationToken(carryingTheName, List.of(), "preferred_username")));
        assertEquals("notenodeallowed",
                CallerLogin.loginOf(new JwtAuthenticationToken(carryingTheName, List.of(), "a-claim-not-in-this-token")));
    }

    @Test
    void aPrincipalThatCarriesNoClaimsHasNoNameAndIsRefusedRatherThanGuessedAt() {
        // The authorities-taking constructor, the one `AuthControllerTest` measures as the difference that matters:
        // the two-argument form is never authenticated, and an unauthenticated principal names no caller either way.
        assertNull(CallerLogin.loginOf(new TestingAuthenticationToken("some-name", "credentials-not-used",
                List.of())));
    }

    @Test
    void aNameWiderThanTheColumnIsRefusedRatherThanShortened() {
        // `note_restore.restored_by` and `note.last_changed_by` are varchar(255). Cutting a longer name down invents a
        // name the caller never used, which is the one thing a who-column may not do - so the answer is no name, and
        // the caller of this answers that as a refusal.
        String tooLong = "n".repeat(256);

        assertNull(CallerLogin.loginOf(bearer(claims("sub", "66666666", "preferred_username", tooLong))));
        assertEquals("x".repeat(255), CallerLogin.loginOf(bearer(claims(
                "sub", "77777777", "preferred_username", "x".repeat(255)))));
    }

    /*
     * ==========================================================================================
     * NEW 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 4 - ALL THE CASES): THE REFUSAL HALF,
     * `CallerLogin.requireName`, called here for the first time in this file's history.
     *
     * The name and the refusal are one decision made in one place, the way `service/RevisionGuard` says "no counter"
     * once for eight guarded writes. These rows read the decision as data: what comes back when there is a name, what
     * is thrown when there is not, and the exact sentence a user sees - typed out here in full rather than built inside
     * the assertion, because a sentence a test assembles the way the code assembles it proves nothing about the
     * sentence.
     * ==========================================================================================
     */

    @Test
    void requireNameHandsBackTheNameTheCredentialsCarriedUnchanged() {
        // No trimming, no lowering, no re-reading, no fallback applied on top of a name that is already there - the
        // name a record carries is the name the caller was given, character for character.
        assertEquals("notenodedemo", CallerLogin.requireName("notenodedemo", "note", "save"));
        assertEquals("notenode_backend", CallerLogin.requireName("notenode_backend", "folder", "create"));
    }

    @Test
    void requireNameRefusesNoNameAtAllWithThisApplicationsUnauthorizedAnswer() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> CallerLogin.requireName(null, "note", "save"));

        // `web/ApiProblemAdvice` maps THIS exception and no other to 401 in this application's one error shape; the
        // status itself is pinned address-side in the two controller files, and no such claim is made here.
        assertEquals("A note save records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
    }

    @Test
    void requireNameRefusesABlankNameExactlyAsItRefusesNull() {
        // `loginOf` never hands one over - it reads a blank claim as no claim - but a name that arrives blank from any
        // other caller is refused the same way, so this refusal cannot be talked past by a name made of spaces.
        UnauthorizedException spaces = assertThrows(UnauthorizedException.class,
                () -> CallerLogin.requireName("   ", "note", "save"));
        UnauthorizedException empty = assertThrows(UnauthorizedException.class,
                () -> CallerLogin.requireName("", "note", "save"));

        assertEquals("A note save records who made it: the credentials this request arrived with name no user.",
                spaces.getMessage());
        assertEquals(spaces.getMessage(), empty.getMessage(),
                "blank and none are refused with one sentence, not two");
    }

    @Test
    void everyNoteWriteRefusalNamesItsOwnActionInOneSentence() {
        // Six writes of `note`, six sentences, each typed out in full. Only the ACTION moves between them, because the
        // sentence is one sentence built around the two words the caller hands in - which is the whole point of having
        // the refusal in one place instead of six.
        assertEquals("A note create records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "create")).getMessage());
        assertEquals("A note save records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "save")).getMessage());
        assertEquals("A note rename records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "rename")).getMessage());
        assertEquals("A note move records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "move")).getMessage());
        assertEquals("A note delete records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "delete")).getMessage());
        assertEquals("A note restore records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "restore")).getMessage());
    }

    @Test
    void everyFolderWriteRefusalNamesItsOwnActionInOneSentence() {
        // Four writes of `notenode`, and the SUBJECT is what tells them apart from the six above: the same place says
        // "folder" here and "note" there, so ten addresses cannot grow ten differently-worded refusals.
        assertEquals("A folder create records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "folder", "create")).getMessage());
        assertEquals("A folder rename records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "folder", "rename")).getMessage());
        assertEquals("A folder delete records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "folder", "delete")).getMessage());
        assertEquals("A folder restore records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "folder", "restore")).getMessage());
    }

    @Test
    void theVersionRestoreRefusalSitsInThisOnePlaceWithTheSentenceItsOwnTestsAlreadyRead() {
        // THE PIN OF THE MOVE. Before this piece, `NoteVersionRestoreService` wrote this refusal itself in four lines;
        // it now asks `requireName(name, "version", "restore")` to write it. `NoteVersionRestoreServiceTest` and
        // `NoteVersionRestoreControllerTest` already read the sentence below and neither was edited for this piece - so
        // the assertion here is that the sentence this one place builds is character for character the sentence those
        // two files already pin. A refusal that moved without moving its wording is the difference between a refactor
        // and a re-wording, and only the read-out can tell them apart.
        assertEquals("A version restore records who made it: the credentials this request arrived with name no user.",
                assertThrows(UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "version", "restore")).getMessage());

        // And the version restore has a name to keep as well as a refusal: the name it is handed comes back, the way
        // every other write's does.
        assertEquals("notenodedemo", CallerLogin.requireName("notenodedemo", "version", "restore"));
    }
}

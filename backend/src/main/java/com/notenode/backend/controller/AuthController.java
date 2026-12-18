package com.notenode.backend.controller;

import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.notenode.backend.dto.UserIdentityResponse;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.service.CallerLogin;

/**
 * Session / authentication info endpoint.
 *
 * The server-side session (set by spring-boot-starter-oauth2-client during the OIDC login) is the
 * only credential the SPA relies on today - see decision D3 in docs/MASTER_PLAN.md 4.
 * The previously commented-out "put id_token / access_token in HttpOnly cookies" experiment was
 * removed in P1 (docs/MASTER_PLAN.md 5.3); it is preserved in git history
 * (commit 87fdffa^ and earlier) if the Bearer + refresh epic (P6) ever wants it back.
 */
@RestController
public class AuthController {

    /**
     * NEW 18 Dec 2026 - FINISH OF ROW 1 (the owner's word: "implement all of it"): the allowed-origin list the
     * redirect gate below reads, injected from the SAME property the CORS mapping reads -
     * notenode.cors.allowed-origins, read by `config/WebConfig` (2026-11-03, WebConfig.java:25-26 as committed then)
     * into its own field. Same key, same default, same comma-separated form: ONE source of truth in
     * application.yaml feeds both classes, and 0 copy of the list exists here. Constructor injection rather than a
     * field `@Value` because `standaloneSetup` runs no `@Value` at all and the redirect tests must name, in the test,
     * the exact list each row depends on; production wiring is one Spring-managed constructor call and moves in no
     * other way.
     */
    private final List<String> allowedOrigins;

    public AuthController(
            @Value("${notenode.cors.allowed-origins:http://localhost:5173}") List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    /**
     * P5.9 commit C2 (the user's B1 ruling, logs/p5_f637_answer_A2_B1_verbatim.txt): the two refusal bodies of this
     * endpoint stop being hand-written Maps. They are thrown as {@link UnauthorizedException} - the class this codebase
     * has carried with no call site since P1 - and {@code ApiProblemAdvice} answers them as the one RFC-9457
     * ProblemDetail every refusal this app now writes shares (ruling A, logs/p5_f614_answer_item1_A_verbatim.txt: the
     * ProblemDetail REPLACES the hand-written body on every moved path; ruling 4 "USE",
     * logs/p5_f616_answer_items2to5_verbatim.txt item 4: the class is wired in, not deleted).
     *
     * WHAT MOVES AND WHAT DOES NOT: the two 401 answers move. The 200 body {@code {"ok":"User is authenticated"}} and the
     * 302 redirect are SUCCESS shapes and are untouched - the 200 one is pinned by the P1 rule quoted below and by the
     * capture pair, and C2 is a fold of refusals, not of successes. THE SENTENCES ARE THE ONES THIS ENDPOINT ALREADY WROTE,
     * kept verbatim in {@code detail} because C2 changes SHAPE only; the two sentences this rung is ruled to rewrite are
     * the two upload refusals, and they move in C3, not here.
     *
     * THE PAIR CONSEQUENCE, written here so the commit cannot hide it: the line this endpoint contributes to
     * docs/baseline (GET /check-auth, 401, the "no such auth" body, 52 B, canonical hash d2e8196e8cd1a875 as recorded in
     * docs/baseline/auth-shapes-20261024-p5.12.txt) MOVES once this code is live. That move is DATA (G27 / G55 / G56), it
     * is proved off SAVED BODIES and their hashes and never off a probe line, and NOTHING of it is live yet: backend 3736
     * (booted 24/10/2026 14:17:31) still serves the classes it loaded before this advice existed, and a restart is the
     * user's word alone.
     */
    @GetMapping("/check-auth")
    public ResponseEntity<Map<String, Object>> checkAuth(
            Authentication authentication,
            @RequestParam(value = "redirect", required = false) String redirect) {

        if (authentication == null || !authentication.isAuthenticated()) {
            // C2: thrown, not returned. ApiProblemAdvice answers it - see the measured mapping there.
            throw new UnauthorizedException("User is not authenticated");
        }

        if (authentication instanceof OAuth2AuthenticationToken oauth2Token) {
            // OAuth2/OIDC login: keep the session, optionally bounce the browser back to the SPA.
            // NEW 18 Dec 2026, row 1 of the owner-ordered backend fixes: the value no longer goes straight to
            // URI.create. `redirectLocationFor` answers null for anything that is not site-relative, and null lands on
            // the 200 below - the answer this address already gave when the parameter was absent.
            URI redirectLocation = redirectLocationFor(redirect);
            if (redirectLocation != null) {
                return ResponseEntity.status(HttpStatus.FOUND)
                        .location(redirectLocation)
                        .build();
            }
            return ResponseEntity.status(HttpStatus.OK)
                    // P1 rule: payload shape must stay identical to the 3.5.16 baseline
                    // (docs/MASTER_PLAN.md 4 'refactor = behaviour-preserving'). Adding the username
                    // here is a P3 item, not a P1 one.
                    .body(Map.of("ok", "User is authenticated"));
        }

        // C2: the branch a Bearer-authenticated request actually lands on (a JwtAuthenticationToken is authenticated but
        // is NOT an OAuth2AuthenticationToken) - the branch the capture pair records at 52 B. Thrown now, same sentence.
        throw new UnauthorizedException("User is not authenticated - no such auth");
    }

    /**
     * NEW 18 Dec 2026 - ROW 1 OF THE OWNER-ORDERED BACKEND FIXES: the gate in front of the 302 `Location`.
     *
     * WHAT THE LINE DID BEFORE IT WAS TOUCHED, read whole first (this method, the lines above): every value a caller
     * put in `?redirect=` became the `Location` of a 302, because `URI.create` accepts an absolute URI. So
     * `?redirect=http://evil.example` answered `302 / Location: http://evil.example`, and `?redirect=//evil.example`
     * answered the same shape - a `//`-led reference is protocol-relative, so the browser keeps the current scheme and
     * leaves this site - and `?redirect=\evil.example` reached `URI.create` as junk. This is the open-redirect shape,
     * and this address is the one reached straight after the OIDC round trip, so the bounce happens while the caller
     * holds a fresh session: the site that session is carried to was whatever the caller typed.
     *
     * THE RULE THAT REPLACES IT, one rule only: a `Location` is built for a SITE-RELATIVE path. The value must start
     * with a single `/`, and its second character must be neither `/` nor `\` (that pair is what blocks `//evil` and
     * `/\evil`); a `scheme:` form can never pass the first test because it cannot start with `/`. Everything else -
     * no value, an empty value, a backslash-led value, a scheme-led value, a value `URI` cannot even parse - answers
     * the default this address already answers when the parameter is absent: its 200 body, no `Location`. That default
     * is not invented here; it is the fall-through the old `redirect != null && !redirect.isEmpty()` test already had.
     * THE PARSE IS INSIDE THE GATE ON PURPOSE: a value this method refuses never reaches `URI.create`, so a malformed
     * redirect answers that same 200 rather than an exception the advice would have to describe.
     *
     * WHAT MOVES WITH IT, said here so the diff cannot hide it: `AuthControllerTest` pinned an ABSOLUTE value
     * (`?redirect=http://localhost:5173/after-login` -> 302) as a success shape, and that pin is re-pointed in that
     * file in a dated block, because the value it sends is now one of the refused ones. The SPA sends absolute values
     * too - `frontend/notenode-app/src/stores/session.ts:39` passes whatever it is handed, and its callers hand it
     * `window.location.href` or `window.location.origin` (`App.vue:63`, `src/router/index.ts:137`, `views/Home.vue:18`,
     * `views/HelpPage.vue:38`). The frontend half is the owner's door and 0 line of it is touched here; the finding is
     * reported beside this fix instead.
     *
     * FINISHED 18 Dec 2026, SAME ROW (the owner's word: "implement all of it"): the rule above has a SECOND accepted
     * shape, and the bounce the paragraph above reports as broken is what it restores. An ABSOLUTE `http`/`https` URI
     * is accepted too, when - and only when - its ORIGIN (scheme + host + port, read off `URI`, with default ports
     * folded first: `http` with no port and `http` with port 80 normalize to one string, `https` / 443 likewise) is
     * the exact normalized match of one entry of notenode.cors.allowed-origins, the ONE list `config/WebConfig`
     * already reads for CORS - this class injects the same property key and copies 0 list. Everything else answers
     * the SAME 200 default as before: `//x` and `/\x` have no scheme, so they are not absolute and the character
     * tests still refuse them byte for byte as written above; a scheme other than http/https, an absolute value whose
     * origin no configured entry names, a `javascript:`/opaque value with no host, and a value `URI` cannot parse
     * (the parse moved above the character tests so the absolute branch can judge it, and it still answers `null`,
     * never an exception) all keep the refusal. Site-relative acceptance is unmoved: same tests, same answers. The
     * frontend half is still the owner's door and 0 line of it is touched; with this rule live an absolute value the
     * SPA already sends (`window.location.href` / `.origin` at its own configured origin) bounces again.
     */
    private URI redirectLocationFor(String redirect) {
        if (redirect == null || redirect.isEmpty()) {
            return null;
        }
        URI candidate;
        try {
            // NEW 18 Dec 2026 (same row): the parse moved ABOVE the character tests, because the absolute branch
            // below must judge a parsed URI. An unparsable value answers `null` here exactly as it did when the
            // parse sat at the end of this method: the gate refuses it, it reaches nothing.
            candidate = URI.create(redirect);
        } catch (IllegalArgumentException unusable) {
            return null;
        }
        if (candidate.isAbsolute()) {
            // NEW 18 Dec 2026 (same row): accepted when - and only when - its normalized origin is a configured
            // allowed origin. Every other absolute value answers `null`, the same 200 default.
            return isAllowedAbsoluteOrigin(candidate) ? candidate : null;
        }
        if (redirect.charAt(0) != '/') {
            // A scheme (`http:`, `https:`, `javascript:`) or a bare host: nothing rooted at this site starts any other way.
            return null;
        }
        if (redirect.length() > 1) {
            char second = redirect.charAt(1);
            if (second == '/' || second == '\\') {
                // `//evil.example` (protocol-relative) and `/\evil.example` - both leave this site.
                return null;
            }
        }
        return candidate;
    }

    /**
     * NEW 18 Dec 2026 - FINISH OF ROW 1, SAME ROW AS ABOVE: does this absolute URI's origin match a configured
     * allowed origin?
     *
     * THE MATCH, exactly: scheme + host + port of the candidate, default ports folded (`http` with no port == `http`
     * with port 80; `https` with no port == `https` with port 443), compared as an EXACT string against the same
     * normalization of each configured entry. Scheme and host are compared lower-case, per RFC 3986. A scheme that is
     * not http/https, a URI with no host (an opaque form), a configured entry that cannot be parsed or names no host:
     * each refuses or skips - an entry this method cannot read can never ALLOW anything, only fail to match.
     */
    private boolean isAllowedAbsoluteOrigin(URI candidate) {
        String scheme = normalizedScheme(candidate.getScheme());
        if (candidate.getHost() == null) {
            return false;
        }
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            return false;
        }
        String origin = normalizedOrigin(scheme, candidate.getHost(), candidate.getPort());
        for (String configured : allowedOrigins) {
            URI configuredUri;
            try {
                configuredUri = URI.create(configured.trim());
            } catch (IllegalArgumentException unusable) {
                continue;
            }
            String configuredScheme = normalizedScheme(configuredUri.getScheme());
            if (configuredUri.getHost() == null
                    || (!"http".equals(configuredScheme) && !"https".equals(configuredScheme))) {
                continue;
            }
            if (normalizedOrigin(configuredScheme, configuredUri.getHost(), configuredUri.getPort()).equals(origin)) {
                return true;
            }
        }
        return false;
    }

    /** The scheme lower-case for comparison, or empty when the value names none. */
    private static String normalizedScheme(String scheme) {
        return scheme == null ? "" : scheme.toLowerCase(Locale.ROOT);
    }

    /** `scheme://host`, plus the port only when it is not that scheme's default port (-1 or the spelled default). */
    private static String normalizedOrigin(String scheme, String host, int port) {
        StringBuilder origin = new StringBuilder(scheme).append("://").append(host.toLowerCase(Locale.ROOT));
        boolean defaultPort = ("http".equals(scheme) && (port == -1 || port == 80))
                || ("https".equals(scheme) && (port == -1 || port == 443));
        if (!defaultPort) {
            origin.append(':').append(port);
        }
        return origin.toString();
    }

    /**
     * NEW 2026-10-25 - "who is signed in", asked of the credentials the caller already arrived with.
     *
     * WHY THIS ADDRESS EXISTS. The browser has always had a place for this answer and never a source for it:
     * {@code src/components/AboutDialog.vue} renders {@code User: {{ user }}},
     * {@code src/features/browse/useBrowseModel.ts} builds that string as
     * {@code `${firstname} ${lastname} (${login})`} out of {@code src/stores/userStore.ts}, and that store's writer
     * action {@code setUserMetadata} had no call site anywhere in {@code src} - the About line shipped as two spaces
     * and a pair of parentheses, and {@code useBrowseModel.ts}'s own header named the gap as candidate D-16, "ruled
     * DEFERRED to the Keycloak retrieval work". This is that retrieval. Your word of 2026-10-25, and your ruling on
     * where it lives: a NEW address, so that every saved reading stays exactly where it is.
     *
     * WHY IT CANNOT BE FRONTEND-ONLY. The only credential the SPA holds is the HttpOnly session cookie (decision D3)
     * and it cannot read it; the SPA's whole knowledge of the session is the status code of {@code /check-auth}. So
     * the identity has to be answered by the one side that does hold it - this server, which the OIDC login already
     * filled: {@code RoleCarryingOidcUserService} rebuilds the session user out of the ID token AND the userinfo
     * response Keycloak handed the login, which is why this endpoint needs no call to Keycloak and no new token.
     *
     * WHY A NEW ADDRESS AND NOT A WIDER {@code /check-auth}. The 200 body of this class's other address is pinned by
     * the rule quoted above ({"payload shape must stay identical to the 3.5.16 baseline"}), and the saved shape pair
     * holds its own line for the same address - 401 at 114 bytes, because the probe authenticates with a bearer token
     * while that 200 body belongs to a browser session. Widening the address would lift the rule and change the saved
     * line. {@code /check-auth} is therefore untouched here, its 200 body
     * byte for byte as it was, and this address is added beside it. Re-taken live after the rebuild and restart this
     * piece needed: the four readings this phase pins (611 bytes / {@code 24c27c4a4a2e5aec}, 963 /
     * {@code 3333fe863490ae5d}, 970 / {@code 9f4bc70fca0b73d0}, 2877) did not move, all eleven smoke addresses are still
     * answered 401, and both fresh pairs differ from the pairs they replace by ONE line each - the header line naming
     * the label and the clock of the run, which is neither the code nor the data. This address was deliberately NOT
     * added to either probe list ({@code scripts/shapes.sh} PATHS, {@code scripts/smoke.sh} ENTRIES): adding a line
     * changes the harness, and pairs are only comparable with the same harness. The pair the next comparison starts
     * from is {@code docs/baseline/auth-shapes-20261025-p5.23identity.txt} with
     * {@code docs/baseline/smoke-20261025-p5.23identity-anonymous.txt}. That {@code /check-auth} stays as it is was
     * your choice, one word: "1".
     *
     * WHO MAY ASK. Nothing is added to the security rules and nothing is needed: {@code SecurityConfig} asks for an
     * authenticated caller holding {@code ROLE_DEFAULT-ROLES-NOTENODE} on every address except {@code /login/**}, so
     * this one inherits the gate as shipped. MEASURED live on the running stack, 2026-10-25: this address answers 200
     * with the harness identity - 84 bytes, {@code login} = {@code service-account-notenode_backend} and the other
     * three fields empty, because a machine account carries no profile - and an anonymous request to it is answered 401
     * with an empty body, like every other address on this server. WHAT HAS NEVER BEEN READ OFF THE WIRE FOR THIS
     * ADDRESS is a 403: the gate's 403 was measured live at {@code /check-auth} (the user's own sign-in, 2026-10-25),
     * and the rule that produced it covers every address except {@code /login/**}, which is why a signed-in caller
     * without the role is refused by {@code NotAuthorizedAccessDeniedHandler} before this method is reached - but
     * nobody has asked THIS address while holding no role, and this writing does not claim it was seen.
     *
     * THE PRINCIPALS IT READS, both of them real paths into this server - and, since the fold of 2026-11-01 (P5.1 row
     * 2, docs/P5.1-PLAN.md section 3.7 Q9), read in ONE place rather than spelled a second time in this file:
     *  - the browser login: an {@link OAuth2AuthenticationToken} whose principal is an
     *    {@link org.springframework.security.oauth2.core.oidc.user.OidcUser}, carrying the
     *    ID token claims and, when the login fetched one, the userinfo claims (userinfo read last, so a value Keycloak
     *    puts in userinfo wins over the same claim in the token);
     *  - a bearer token: a
     *    {@link org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken}, whose own
     *    {@link org.springframework.security.oauth2.jwt.Jwt} claims are read. This is the half the
     *    shape harness uses, and the half measured on the machine identity - see {@link UserIdentityResponse} for the
     *    claim names this realm really fills and for what is NOT filled.
     * Claims are merged with the ID token first and userinfo second, into a copy: neither the session user nor the
     * token is written to. That merging is {@code service/CallerLogin#claimsOf} now - the same reading every WRITE of
     * both tables already uses for the name it stores - so the identity this address answers and the name a row carries
     * cannot come from two different readings of one caller.
     *
     * WHAT AN ANSWER LOOKS LIKE WHEN A CLAIM IS NOT THERE: an empty string, per field, never a guess and never a
     * refusal - see {@link UserIdentityResponse} for the mapping and for the measurement behind it. A caller who is
     * not authenticated at all is refused in the one shared error shape this app uses for every failure, with the
     * sentence this class already writes for that case.
     */
    @GetMapping("/auth/user")
    public ResponseEntity<UserIdentityResponse> userIdentity(Authentication authentication) {

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UnauthorizedException("User is not authenticated");
        }

        return ResponseEntity.ok(identityFrom(CallerLogin.claimsOf(authentication)));
    }

    /**
     * The mapping: claim names this provider names, or an empty string. Documented in full on
     * {@link UserIdentityResponse}, including what was measured on this realm and what was not.
     */
    static UserIdentityResponse identityFrom(Map<String, Object> claims) {

        String login = firstNamed(claims.get("preferred_username"), claims.get("sub"));

        return new UserIdentityResponse(
                login,
                textOf(claims.get("email")),
                textOf(claims.get("given_name")),
                textOf(claims.get("family_name")));
    }

    /** A claim value as text, or an empty string when the claim is absent or is not a string. */
    private static String textOf(Object value) {
        return value instanceof String text ? text : "";
    }

    /** The first of two claims that names something. */
    private static String firstNamed(Object first, Object second) {
        String value = textOf(first);
        return value.isEmpty() ? textOf(second) : value;
    }
}

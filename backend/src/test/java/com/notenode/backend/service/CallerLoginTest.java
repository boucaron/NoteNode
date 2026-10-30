package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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
}

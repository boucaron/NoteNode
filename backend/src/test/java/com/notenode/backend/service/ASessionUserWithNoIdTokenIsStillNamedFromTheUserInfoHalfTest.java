package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group G's third slice: line **150** of `service/CallerLogin`, `if (oidcUser.getIdToken() != null)`, and
 * the half the number says was never taken - the FALSE half, a session user who carries a userinfo payload and NO ID
 * token.
 *
 * WHY THE NAME STILL ARRIVES, which is the fact worth pinning: `claimsOf` merges the ID token's claims and then the
 * userinfo claims over them (lines 150-155), and the name a write of this application records comes out of that merge
 * (line 162's `preferred_username`, falling back to `sub`). A login that produced a userinfo payload but no ID token is
 * therefore still a named caller - and the guard on line 150 is what keeps that from being a `NullPointerException` on
 * `oidcUser.getIdToken().getClaims()`.
 *
 * THE PRINCIPAL IS A MOCK AND THE REASON IS SAID: `OidcUser` is an interface whose full shape (ID token, userinfo,
 * claims, attributes, name, authorities) belongs to Spring Security, and the only way to hand this method a session
 * user carrying a userinfo payload and no ID token is to ask one for those two answers. `DefaultOidcUser` will not do
 * it - its constructor insists on an ID token - which is what the first draft of this row measured when it tried
 * (`IllegalArgumentException`, from the shipped constructor, not from this file). Nothing about the mock is a claim
 * about Keycloak: the two answers the mock gives are the only two this method reads.
 */
class ASessionUserWithNoIdTokenIsStillNamedFromTheUserInfoHalfTest {

    private static final String LOGIN = "notenodedemo";
    private static final String SUBJECT = "22222222-2222-2222-2222-222222222222";

    private static OidcUser userCarryingUserInfoOnly() {
        OidcUser oidcUser = mock(OidcUser.class);
        when(oidcUser.getIdToken()).thenReturn(null);
        when(oidcUser.getUserInfo()).thenReturn(new OidcUserInfo(Map.of(
                "sub", SUBJECT,
                "preferred_username", LOGIN,
                "email", "someone@example.invalid")));
        return oidcUser;
    }

    /**
     * LINE 150, THE FALSE HALF, AND THE MERGE THAT FOLLOWS IT. No ID token, so line 151 never runs; the userinfo
     * claims are what the merge answers, and the name `CallerLogin` reads out of them is the name every write of this
     * application would stamp.
     */
    @Test
    void aSessionUserCarryingOnlyAUserInfoPayloadIsStillReadAndStillNamed() {
        var authentication = new UsernamePasswordAuthenticationToken(userCarryingUserInfoOnly(),
                "credentials-not-read-here", List.of());

        Map<String, Object> claims = CallerLogin.claimsOf(authentication);

        assertEquals(LOGIN, CallerLogin.loginOf(authentication),
                "the name a write would record comes out of the userinfo half alone - line 150 answered false and "
                        + "nothing was lost");
        assertEquals(SUBJECT, claims.get("sub"));
        assertEquals("someone@example.invalid", claims.get("email"), "the userinfo claims are the whole of the merge");
    }

    /**
     * THE OTHER HALF, RUN ONCE SO THE ROW ABOVE CANNOT BE READ as "the ID token is ignored": with an ID token present
     * and a userinfo payload present, the userinfo claims OVERRIDE the ID token claims, which is what the header of
     * `claimsOf` promises (line 131-133: "the ID token's claims first, then - overriding - the userinfo").
     */
    @Test
    void whenBothTokensAreThereTheUserInfoClaimsOverrideTheIdTokenClaimsAndWhatOnlyTheTokenCarriesSurvives() {
        java.time.Instant now = java.time.Instant.now();
        OidcIdToken idToken = new OidcIdToken("made-up-id-token-never-verified-here", now, now.plusSeconds(300),
                Map.of("sub", SUBJECT, "preferred_username", "id-token-name", "email_verified", Boolean.TRUE));

        OidcUser oidcUser = mock(OidcUser.class);
        when(oidcUser.getIdToken()).thenReturn(idToken);
        when(oidcUser.getUserInfo()).thenReturn(new OidcUserInfo(Map.of(
                "sub", SUBJECT, "preferred_username", LOGIN)));

        var authentication = new UsernamePasswordAuthenticationToken(oidcUser, "credentials-not-read-here", List.of());

        Map<String, Object> claims = CallerLogin.claimsOf(authentication);

        assertEquals(LOGIN, claims.get("preferred_username"), "the userinfo copy won");
        assertEquals(Boolean.TRUE, claims.get("email_verified"),
                "and a claim only the ID token carried is still there - the merge adds, it does not replace");
    }

    /**
     * A session user with NEITHER token: the merge answers an empty map, `loginOf` answers null and `requireName`
     * refuses with the 401 sentence. Run here because it is the case directly underneath line 150's false half and the
     * one a reader would otherwise have to infer.
     */
    @Test
    void aSessionUserCarryingNeitherTokenNamesNobodyAndIsRefusedAsA401ByEveryWrite() {
        OidcUser oidcUser = mock(OidcUser.class);
        when(oidcUser.getIdToken()).thenReturn(null);
        when(oidcUser.getUserInfo()).thenReturn(null);
        var authentication = new UsernamePasswordAuthenticationToken(oidcUser, "credentials-not-read-here", List.of());

        assertTrue(CallerLogin.claimsOf(authentication).isEmpty(), "nothing to merge, so nothing to read");
        assertNull(CallerLogin.loginOf(authentication));

        com.notenode.backend.exception.UnauthorizedException refused = org.junit.jupiter.api.Assertions
                .assertThrows(com.notenode.backend.exception.UnauthorizedException.class,
                        () -> CallerLogin.requireName(null, "note", "save"));
        assertEquals("A note save records who made it: the credentials this request arrived with name no user.",
                refused.getMessage());
    }

    /** THE NON-SESSION PRINCIPAL, kept so the three rows above cannot be read as "only an OidcUser is read": a
     * principal that is a plain user, neither an OidcUser nor a Jwt, carries no claims and is named by nobody. */
    @Test
    void aPrincipalThatIsNeitherASessionUserNorAJwtCarriesNoClaims() {
        User plain = new User(LOGIN, "password-not-read-here", List.of());
        var authentication = new UsernamePasswordAuthenticationToken(plain, "password-not-read-here", List.of());

        assertTrue(CallerLogin.claimsOf(authentication).isEmpty());
        assertNull(CallerLogin.loginOf(authentication));
    }
}

package com.notenode.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group F - the four corners of the LOGIN path's user service that no test of this repository ever walked.
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **68** (`1 of 2`) - the `userRequest.getAccessToken() == null` half.
 *  - **70** (`1 of 2`) and **71** - the half where the role reading ADDS NOTHING and the user the framework built is
 *    handed back as it arrived.
 *  - **75** (`1 of 2`) and **78** - the half where the user already carries a `OidcUserInfo` payload and the enriched
 *    user has to be rebuilt WITH that payload instead of without it.
 *
 * WHAT WAS ALREADY COVERED, measured before writing rather than assumed (G40): the committed file
 * `RoleNamesBecomeCapitalisedAuthoritiesOnBothCopiesOfTheRuleTest`, line 324, already runs the shipped `loadUser` end
 * to end with a fabricated request whose ID token NAMES a realm role - that is the false half of line 70 and the `userInfo == null` half of line 75, which is
 * why the number lists 71 and 78 and not 76. `RoleCarryingOidcUserServiceTest` covers the mapping seam
 * (`carryingKeycloakRoles`) for the same three shapes, and the seam is not what this file is about: the seam is static
 * and the address is not, and it is the address that a login actually calls.
 *
 * NO NETWORK, NO LOGIN, NO KEYCLOAK, said three ways because it is the thing a reader of this file should check first.
 *  1. The three URIs of the `ClientRegistration` below point at 127.0.0.1 PORT 1, where nothing listens on this box -
 *     the same defensive choice the committed test named above made, so that if the framework ever decided to reach
 *     out on this path the run would fail on a connection instead of touching an identity provider.
 *  2. `setRetrieveUserInfo(request -> false)` is the shipped parent class's own public seam (measured with javap over
 *     `spring-security-oauth2-client-7.1.2.jar`: `setRetrieveUserInfo(Predicate<OidcUserRequest>)` and
 *     `setOidcUserConverter(Converter<OidcUserSource, OidcUser>)`), and it is what keeps the userinfo ENDPOINT out of
 *     the run: the framework is told, in the open way the framework offers, not to fetch a userinfo payload.
 *  3. The `OidcUserInfo` that line 78 needs is BUILT here, out of claims, through `setOidcUserConverter` - because the
 *     only other way a `OidcUserInfo` arrives is as the answer to a network call, and a network call is not what this
 *     ask is. What is measured is what the shipped lines 74-78 DO with a payload that is there; the payload's origin is
 *     named where it is used.
 *
 * ONE PLANNED HALF THIS FILE COULD NOT REACH, MEASURED AND NAMED RATHER THAN FAKED: line **68**'s
 * `getAccessToken() == null` half. The framework's own `loadUser` reads the access token's scopes first and answers a
 * null token with a `NullPointerException` before this class's line 63 returns - the row written for it below is the
 * evidence, and the remainder is named in plan section 14.
 */
class TheLoginUserLoadThatNeverOnceRanWithoutRolesOrWithAUserInfoPayloadIsRunOnceTest {

    private static final String REALM_ROLE = "notenodeeditor";
    private static final String SUBJECT = "11111111-1111-1111-1111-111111111111";

    private static OidcIdToken idToken(Map<String, Object> claims) {
        Map<String, Object> withSubject = new LinkedHashMap<>(claims);
        withSubject.putIfAbsent("sub", SUBJECT);
        Instant issuedAt = Instant.now();
        return new OidcIdToken("made-up-id-token-never-verified-here", issuedAt,
                issuedAt.plus(300, ChronoUnit.SECONDS), withSubject);
    }

    private static Map<String, Object> claimsWithRealmRoles(String... roleNames) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("realm_access", Map.of("roles", List.of(roleNames)));
        return claims;
    }

    private static OAuth2AccessToken accessTokenWithValue(String value) {
        return new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, value,
                Instant.now().minus(1, ChronoUnit.MINUTES), Instant.now().plus(1, ChronoUnit.MINUTES));
    }

    private static ClientRegistration registrationNothingIsFetchedFrom() {
        return ClientRegistration.withRegistrationId("keycloak")
                .clientId("notenode_backend")
                .clientSecret("not-a-secret-never-used")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri("{baseUrl}/login/oauth2/code/keycloak")
                .scope("openid")
                .authorizationUri("http://127.0.0.1:1/authorization-endpoint-never-called")
                .tokenUri("http://127.0.0.1:1/token-endpoint-never-called")
                .jwkSetUri("http://127.0.0.1:1/jwks-endpoint-never-called")
                .build();
    }

    private static Set<String> namesOf(OidcUser user) {
        return user.getAuthorities().stream().map(GrantedAuthority::getAuthority).collect(Collectors.toSet());
    }

    /**
     * A request that reports NO ACCESS TOKEN to the service, by overriding the getter the shipped line 68 reads. The
     * real `OidcUserRequest` refuses a null token at its own constructor (`OAuth2UserRequest` checks it), so the null
     * this row drives is a request that overrides the getter - the shape of a login exchange that handed this server
     * an ID token and nothing else, which is what line 68's ternary exists to survive: no token, no role names read
     * from one, and no `NullPointerException` on the way to the session.
     */
    private static final class RequestWithNoAccessToken extends OidcUserRequest {
        RequestWithNoAccessToken(ClientRegistration registration, OAuth2AccessToken accessToken, OidcIdToken idToken) {
            super(registration, accessToken, idToken);
        }

        @Override
        public OAuth2AccessToken getAccessToken() {
            return null;
        }
    }

    /**
     * LINE 70 (the `sizes equal` half) AND LINE 71. An ID token with no `realm_access`, and an access token that is an
     * opaque string with no payload segment to read - the two "adds nothing" sources at once. The framework's own
     * authority is still there and NOTHING else is, which is the shipped promise of this class: "this class alone
     * refuses nothing, it only makes the roles arrive".
     *
     * RUN THROUGH THE SHIPPED `loadUser` WITH ITS DEFAULTS UNTOUCHED - no seam, no override, no configuration.
     */
    @Test
    void aLoginWhoseTokensNameNoRoleNamesAddsNothingAndRefusesNobody() {
        OidcIdToken noRoles = idToken(Map.of());
        OidcUserRequest request = new OidcUserRequest(registrationNothingIsFetchedFrom(),
                accessTokenWithValue("opaque-token-with-no-payload-segment"), noRoles);

        OidcUser loaded = new RoleCarryingOidcUserService().loadUser(request);

        Set<String> authorities = namesOf(loaded);
        assertTrue(authorities.stream().noneMatch(name -> name.startsWith("ROLE_")),
                "line 71 answered: nothing was added, so the user that arrives carries no ROLE_ authority - got "
                        + authorities);
        assertTrue(authorities.contains("OIDC_USER"),
                "the authority the framework grants by itself is still there, untouched");
        assertEquals(noRoles, loaded.getIdToken(), "and it is still the same ID token the login delivered");
    }

    /**
     * THE SAME ANSWER, PROVEN AS OBJECT IDENTITY rather than as a set of authorities - which is what line 71 really
     * does (it returns the SAME user, not a copy). The framework's converter seam records the user the framework
     * built; the shipped `loadUser` then hands that very object back.
     */
    @Test
    void aLoginWhoseTokensNameNoRoleNamesHandsBackTheSameUserObjectAndNotACopyOfIt() {
        OidcUserRequest request = new OidcUserRequest(registrationNothingIsFetchedFrom(),
                accessTokenWithValue("opaque-token-with-no-payload-segment"), idToken(Map.of()));

        RoleCarryingOidcUserService service = new RoleCarryingOidcUserService();
        service.setRetrieveUserInfo(userRequest -> false);
        final OidcUser[] frameworkBuilt = new OidcUser[1];
        service.setOidcUserConverter(source -> {
            OidcUser user = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("OIDC_USER")),
                    source.getUserRequest().getIdToken());
            frameworkBuilt[0] = user;
            return user;
        });

        OidcUser loaded = service.loadUser(request);

        assertNotNull(frameworkBuilt[0], "the seam ran, so the framework really did build a user here");
        assertSame(frameworkBuilt[0], loaded,
                "line 71 returns the SAME instance - no new user object, no rebuilt authorities, nothing copied");
    }

    /**
     * LINE 68'S NULL HALF - MEASURED AS UNREACHABLE, AND THIS ROW IS THE EVIDENCE. The plan that put ASK 93 expected
     * this half to be reachable with a request that reports no access token. It is not, and the run said why in one
     * line: a `java.lang.NullPointerException` whose own message is `Cannot invoke
     * "org.springframework.security.oauth2.core.OAuth2AccessToken.getScopes()" because "token" is null`, thrown inside the
     * shipped parent's own `loadUser` (the top frame of the trace is a `org.springframework.security.*` class, which
     * this row asserts below) - the framework reads the access token's SCOPES before `RoleCarryingOidcUserService`'
     * line 63 has even returned, so control never reaches this class's line 68 with a null in hand.
     *
     * So the ternary on line 68 is defensive code that the shipped call path cannot exercise, and this file names that
     * instead of inventing a call path around it: no reflection, no partial construction of the service, no fake
     * request class pretending to be the framework's. What stays open is named in `docs/LEFTOVERS-PLAN.md` section 14
     * and in the ledger block for this act.
     */
    @Test
    void aLoginThatHandedThisServerNoAccessTokenDiesInsideTheFrameworkBeforeThisClassSeesIt() {
        OidcIdToken noRoles = idToken(Map.of());
        OidcUserRequest request = new RequestWithNoAccessToken(registrationNothingIsFetchedFrom(),
                accessTokenWithValue("opaque-token-with-no-payload-segment"), noRoles);

        RoleCarryingOidcUserService service = new RoleCarryingOidcUserService();
        service.setRetrieveUserInfo(userRequest -> false);

        NullPointerException beforeThisClass = org.junit.jupiter.api.Assertions
                .assertThrows(NullPointerException.class, () -> service.loadUser(request));

        assertTrue(beforeThisClass.getStackTrace()[0].getClassName().startsWith("org.springframework.security."),
                "the refusal comes from the framework's own loadUser, above this class's line 63, measured: "
                        + beforeThisClass.getStackTrace()[0]);
    }

    /**
     * LINES 74-78, THE HALF LINE 78 IS THE END OF. A user that carries a userinfo payload AND arrives with role names
     * to add: the shipped code must rebuild it WITH the payload (line 78), because rebuilding without it would drop
     * claims the session already has. The payload is built here through the framework's converter seam for the reason
     * the header gives - the only other origin of a `OidcUserInfo` is a network answer, and this ask ruled no network.
     */
    @Test
    void aUserThatAlreadyCarriesAUserInfoPayloadKeepsItWhenTheRoleNamesAreAdded() {
        OidcIdToken carryingRoles = idToken(claimsWithRealmRoles(REALM_ROLE));
        OidcUserRequest request = new OidcUserRequest(registrationNothingIsFetchedFrom(),
                accessTokenWithValue("opaque-token-with-no-payload-segment"), carryingRoles);

        RoleCarryingOidcUserService service = new RoleCarryingOidcUserService();
        service.setRetrieveUserInfo(userRequest -> false);
        service.setOidcUserConverter(source -> new DefaultOidcUser(List.of(new SimpleGrantedAuthority("OIDC_USER")),
                source.getUserRequest().getIdToken(),
                new OidcUserInfo(Map.of("sub", SUBJECT, "email", "someone@example.invalid"))));

        OidcUser loaded = service.loadUser(request);

        assertTrue(namesOf(loaded).contains("ROLE_" + REALM_ROLE.toUpperCase()),
                "line 78 ran: the realm role arrived on the login path");
        assertNotNull(loaded.getUserInfo(), "and the userinfo payload line 74 read is STILL on the user it returns");
        assertEquals("someone@example.invalid", loaded.getUserInfo().getClaim("email"),
                "the claim survived the rebuild - line 76 would have dropped it, and line 78 is what this file exists"
                        + " to run");
    }

    /**
     * THE CONTRAST INSIDE THE SAME METHOD, run so line 78 cannot be read as the only answer: with role names to add
     * and NO userinfo payload, the rebuilt user is the one line 76 returns and `getUserInfo()` stays null.
     */
    @Test
    void aUserWithRoleNamesToAddAndNoUserInfoPayloadIsRebuiltWithoutOne() {
        OidcIdToken carryingRoles = idToken(claimsWithRealmRoles(REALM_ROLE));
        OidcUserRequest request = new OidcUserRequest(registrationNothingIsFetchedFrom(),
                accessTokenWithValue("opaque-token-with-no-payload-segment"), carryingRoles);

        RoleCarryingOidcUserService service = new RoleCarryingOidcUserService();
        service.setRetrieveUserInfo(userRequest -> false);
        service.setOidcUserConverter(source -> new DefaultOidcUser(List.of(new SimpleGrantedAuthority("OIDC_USER")),
                source.getUserRequest().getIdToken()));

        OidcUser loaded = service.loadUser(request);

        assertTrue(namesOf(loaded).contains("ROLE_" + REALM_ROLE.toUpperCase()));
        assertEquals(null, loaded.getUserInfo(), "line 76 answered - there was no payload to carry");
    }
}

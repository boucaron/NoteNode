package com.notenode.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;

/*
 * ASK 92 ruled by the owner's words "Cover the whole thing now" (2026-11-05): THE ROLE-NAME RULE IS EXECUTED ON BOTH
 * OF ITS COPIES, OVER EVERY SHAPE A CLAIM CAN ARRIVE IN. Row L1 of docs/LEFTOVERS-PLAN.md.
 *
 * WHY THIS FILE EXISTS. This application has TWO copies of one rule, written on purpose: the bearer path maps a JWT's
 * `realm_access.roles` and every `resource_access.<client>.roles` to `ROLE_` plus the name IN CAPITALS
 * (`KeycloakGrantedAuthoritiesConverter`), and the login path does the same thing again
 * (`RoleCarryingOidcUserService.authoritiesFromClaims`). `SecurityConfig`'s gate then asks for one spelled string.
 * The gap JaCoCo measured (plan sections 9 and 10) was not the happy path - that `RoleCarryingOidcUserServiceTest`
 * already runs - it was everything else: **`KeycloakGrantedAuthoritiesConverter` 12 of 18 lines and 4 of 8 branches**
 * (its `resource_access` half had never been taken at all, and neither had the "the claim is there but is not a
 * list" half), and **`RoleCarryingOidcUserService` 20 of 65 lines with 14 branches unrun**, including its
 * compact-token branch, its padding helper, its two "the claims are absent" returns and the seam's
 * "the user already carries a userInfo" line. A rule copied twice drifts. This file runs both copies over the same
 * claims and compares their outputs so a future change to one half is caught by the other.
 *
 * WHAT IS NOT HERE, said rather than hidden. `RoleCarryingOidcUserService.loadUser` is the network half: it hands
 * the request to `OidcUserService`, which is where an identity provider would be contacted. This file runs it only
 * against a fabricated `OidcIdToken` whose issuer is on port 1, where nothing listens - so if the framework ever
 * tried to reach out on this path the test would fail on a connection instead of quietly touching a login system.
 * The line that returns a user WITH a `userInfo` payload is reached through the seam, not through `loadUser`, for
 * the same reason: a real `OidcUserInfo` comes from a userinfo call.
 */
class RoleNamesBecomeCapitalisedAuthoritiesOnBothCopiesOfTheRuleTest {

    private static final String REALM_ROLE = "default-roles-notenode";

    private static Jwt jwtWithClaims(Map<String, Object> claims) {
        Instant now = Instant.now();
        return new Jwt("made-up-token-never-verified-here", now.minus(1, java.time.temporal.ChronoUnit.MINUTES),
                now.plus(1, java.time.temporal.ChronoUnit.MINUTES), Map.of("alg", "RS256", "typ", "JWT"), claims);
    }

    private static Map<String, Object> claimsWithRealmRoles(String... roles) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        claims.put("realm_access", Map.of("roles", List.of(roles)));
        return claims;
    }

    private static Set<String> namesOf(Set<GrantedAuthority> authorities) {
        return authorities.stream().map(GrantedAuthority::getAuthority).collect(Collectors.toSet());
    }

    /** The converter half, run over the claim shapes a Keycloak token can actually carry. */
    @Test
    void theBearerConverterMapsRealmRolesAndClientRolesToTheSameSpellingAndRefusesNothingItIsNotGiven() {
        KeycloakGrantedAuthoritiesConverter converter = new KeycloakGrantedAuthoritiesConverter();

        // Realm roles - the path every read of this app depends on.
        assertEquals(Set.of("ROLE_" + REALM_ROLE.toUpperCase()),
                namesOf(new java.util.HashSet<>(converter.convert(jwtWithClaims(claimsWithRealmRoles(REALM_ROLE))))));

        // Client roles under resource_access - the half no test in this repository had ever taken (JaCoCo: 12 of 18
        // lines, 4 of 8 branches). A Keycloak client role arrives as resource_access.<clientId>.roles.
        Map<String, Object> withClientRole = claimsWithRealmRoles("reader");
        withClientRole.put("resource_access", Map.of("notenode_backend", Map.of("roles", List.of("writer"))));
        assertEquals(Set.of("ROLE_READER", "ROLE_WRITER"),
                namesOf(new java.util.HashSet<>(converter.convert(jwtWithClaims(withClientRole)))));

        // resource_access present, but the client entry names no roles list: adds nothing, throws nothing.
        Map<String, Object> clientWithoutRoles = new LinkedHashMap<>();
        clientWithoutRoles.put("sub", "sub-value");
        clientWithoutRoles.put("resource_access", Map.of("notenode_backend", Map.of()));
        assertTrue(converter.convert(jwtWithClaims(clientWithoutRoles)).isEmpty(),
                "a client entry with no roles list adds no authority");

        // No role claims at all: the empty answer, which is what a token from another realm produces.
        Map<String, Object> noRoles = new LinkedHashMap<>();
        noRoles.put("sub", "sub-value");
        assertTrue(converter.convert(jwtWithClaims(noRoles)).isEmpty(), "no claims, no authorities");

        // A claim present but shaped wrong (a String where a Map is expected). THE FIRST DRAFT OF THIS LINE ASSERTED
        // THE OPPOSITE OF THE TRUTH - "a malformed realm_access adds nothing and throws nothing" - and the run answered
        // `java.lang.ClassCastException: class java.lang.String cannot be cast to class java.util.Map` out of the
        // shipped converter at KeycloakGrantedAuthoritiesConverter line 19 (suite log p7_r122, scratch probe
        // p7_r124). The wrong shapes are measured one by one in their own test below instead of being asserted here.
        Map<String, Object> wrongly = new LinkedHashMap<>();
        wrongly.put("realm_access", "not-a-map");
        assertThrows(ClassCastException.class, () -> converter.convert(jwtWithClaims(wrongly)),
                "measured: the bearer copy casts this claim and does NOT absorb a shape it is not given");

        // The capitalisation rule, said plainly: the spelling the gate asks for is ROLE_ plus CAPITALS, and Keycloak's
        // own spelling is lowercase. A converter that kept Keycloak's case would refuse every caller in the realm.
        assertEquals(List.of("ROLE_UPPERCASE-ALREADY"),
                converter.convert(jwtWithClaims(claimsWithRealmRoles("Uppercase-Already"))).stream()
                        .map(GrantedAuthority::getAuthority).toList());
    }

    /** The two copies of the rule, run over the same claims and compared. */
    @Test
    void theLoginCopyAndTheBearerCopyOfTheRuleAnswerTheSameAuthoritiesFromTheSameClaims() {
        Map<String, Object> claims = claimsWithRealmRoles(REALM_ROLE, "editor");
        claims.put("resource_access", Map.of("notenode_backend", Map.of("roles", List.of("client-role"))));

        Set<GrantedAuthority> loginCopy = RoleCarryingOidcUserService.authoritiesFromClaims(claims);
        Set<GrantedAuthority> bearerCopy = new java.util.HashSet<>(
                new KeycloakGrantedAuthoritiesConverter().convert(jwtWithClaims(claims)));

        assertEquals(Set.of("ROLE_" + REALM_ROLE.toUpperCase(), "ROLE_EDITOR", "ROLE_CLIENT-ROLE"), namesOf(loginCopy),
                "the login copy");
        assertEquals(namesOf(loginCopy), namesOf(bearerCopy),
                "the two copies of this rule must not drift - they are run over the same claims here so a change to "
                        + "one half is caught by the other");
    }

    private static Map<String, Object> claimOf(String key, Object value) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        claims.put(key, value);
        return claims;
    }

    /**
     * MEASURED AND NOT ASSUMED, and the sharpest finding of this file. The first draft asserted that the two copies of
     * the role rule behave alike over malformed claims. The run and a scratch probe written to measure it before any
     * assertion was written (`C:/msys64/tmp/p7_r123_probe/ClaimShapeProbe.java`, answers in
     * `C:/msys64/tmp/p7_r124_probe_out.txt`) say they do NOT. Over a WELL-FORMED claim the two copies agree authority
     * for authority. Over a MALFORMED one they split: `RoleCarryingOidcUserService` guards every claim with an
     * `instanceof` and answers "adds nothing, throws nothing", while `KeycloakGrantedAuthoritiesConverter` casts each
     * claim and lets a wrong shape travel out as a `ClassCastException` - line 19 (realm_access not a Map), line 21
     * (its roles not a Collection), line 28 (resource_access not a Map), line 31 (a client entry not a Map), and in
     * the ROLE_ mapping (a role name that is not a String). A BLANK role name splits too: the converter hands back the
     * bare authority `ROLE_`, the login copy refuses the name.
     *
     * WHAT THIS DOES NOT DO. It does not change either class: a guard added to the converter is a main-code fix, and a
     * fix is a ruling, which is the owner's to make and not a test's to take. What this test does is pin the measured
     * divergence, so that a change in EITHER direction - a guard added to the converter, or a cast removed from the
     * login copy - arrives as a failing test and not as a quiet drift. The consequence of the divergence, said plainly
     * for the plan: on the bearer path a token whose realm_access is not the shape the code expects does not answer
     * "no roles", it answers an unhandled `ClassCastException`, which is the kind of 500 this application's
     * `ApiProblemAdvice` does not name.
     */
    @Test
    void theTwoCopiesOfTheRuleAgreeOverWellFormedClaimsAndSplitOverEveryMalformedOneTheBearerPathDoesNotGuard() {
        KeycloakGrantedAuthoritiesConverter bearerCopy = new KeycloakGrantedAuthoritiesConverter();

        // The four shapes the converter casts and the login copy guards.
        Map<String, Object> realmNotAMap = claimOf("realm_access", "not-a-map");
        assertThrows(ClassCastException.class, () -> bearerCopy.convert(jwtWithClaims(realmNotAMap)),
                "converter line 19 casts realm_access to a Map");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(realmNotAMap).isEmpty(),
                "the login copy answers the same claim by adding nothing");

        Map<String, Object> rolesNotACollection = claimOf("realm_access", Map.of("roles", "not-a-list"));
        assertThrows(ClassCastException.class, () -> bearerCopy.convert(jwtWithClaims(rolesNotACollection)),
                "converter line 21 casts the roles value to a Collection");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(rolesNotACollection).isEmpty(),
                "the login copy answers it as 'not a collection', which is its own stated rule");

        Map<String, Object> resourceNotAMap = claimOf("resource_access", "not-a-map");
        assertThrows(ClassCastException.class, () -> bearerCopy.convert(jwtWithClaims(resourceNotAMap)),
                "converter line 28 casts resource_access to a Map");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(resourceNotAMap).isEmpty());

        Map<String, Object> clientEntryNotAMap = claimOf("resource_access", Map.of("notenode_backend", "not-a-map"));
        assertThrows(ClassCastException.class, () -> bearerCopy.convert(jwtWithClaims(clientEntryNotAMap)),
                "converter line 31 - its resource_access lambda - casts a client entry to a Map");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(clientEntryNotAMap).isEmpty());

        // A role name that is not a String: the converter's unchecked cast survives the collection and breaks later,
        // in the mapping (the probe answers java.lang.Integer cannot be cast to java.lang.String inside the stream);
        // the login copy skips it, exactly as its own header promises.
        Map<String, Object> integerRole = claimOf("realm_access", Map.of("roles", List.of("kept-role", 7)));
        assertThrows(ClassCastException.class, () -> bearerCopy.convert(jwtWithClaims(integerRole)),
                "the converter never looks at the Integer until it calls toUpperCase on it");
        assertEquals(Set.of("ROLE_KEPT-ROLE"), namesOf(RoleCarryingOidcUserService.authoritiesFromClaims(integerRole)),
                "the login copy keeps only the string");

        // A blank role name: the converter mints an authority with no name behind it; the login copy refuses it.
        Map<String, Object> blankRole = claimOf("realm_access", Map.of("roles", List.of("kept-role", "")));
        assertTrue(bearerCopy.convert(jwtWithClaims(blankRole)).stream().map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_"::equals), "measured: the bearer copy answers a blank name as the bare ROLE_");
        assertFalse(namesOf(RoleCarryingOidcUserService.authoritiesFromClaims(blankRole)).contains("ROLE_"),
                "the login copy refuses a blank name - isBlank is written in its own loop");

        // Where a claim is merely EMPTY rather than wrongly shaped, the two copies agree: nothing added, nothing thrown.
        Map<String, Object> realmWithoutRoles = claimOf("realm_access", Map.of());
        assertTrue(bearerCopy.convert(jwtWithClaims(realmWithoutRoles)).isEmpty());
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(realmWithoutRoles).isEmpty());
        Map<String, Object> clientWithoutRoles = claimOf("resource_access", Map.of("notenode_backend", Map.of()));
        assertTrue(bearerCopy.convert(jwtWithClaims(clientWithoutRoles)).isEmpty());
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(clientWithoutRoles).isEmpty());

        // And where the claims are WELL FORMED they agree authority for authority - the reason this file compares the
        // two copies at all (RoleCarryingOidcUserServiceTest pins the same agreement on the happy path).
        Map<String, Object> wellFormed = claimsWithRealmRoles(REALM_ROLE, "second-role");
        wellFormed.put("resource_access", Map.of("notenode_backend", Map.of("roles", List.of("client-role"))));
        assertEquals(bearerCopy.convert(jwtWithClaims(wellFormed)).stream().map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet()), namesOf(RoleCarryingOidcUserService.authoritiesFromClaims(wellFormed)),
                "well formed claims answer the same three authorities in both copies");
    }

    /** The seams of the login copy, every branch JaCoCo measured as never taken. */
    @Test
    void theLoginCopyAnswersEveryShapeAClaimOrATokenCanArriveIn() {
        // No id token at all, and no claims at all: both are "adds nothing", and both are a return this file now
        // executes (JaCoCo read them as uncovered lines).
        assertTrue(RoleCarryingOidcUserService.authoritiesForToken(null).isEmpty(), "no token, no authorities");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(null).isEmpty(), "no claims, no authorities");

        // A token whose claims carry the roles: the same mapping, reached the way the framework reaches it.
        OidcIdToken idToken = new OidcIdToken("made-up-id-token-never-verified-here", Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES),
                Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES), claimsWithRealmRoles(REALM_ROLE));
        assertEquals(Set.of("ROLE_" + REALM_ROLE.toUpperCase()),
                namesOf(RoleCarryingOidcUserService.authoritiesForToken(idToken)));

        // realm_access present but not a Map, and a roles value present but not a Collection: the two "adds nothing"
        // refusals the shipped addRoleNames makes.
        Map<String, Object> realmNotAMap = new LinkedHashMap<>();
        realmNotAMap.put("realm_access", "not-a-map");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(realmNotAMap).isEmpty());
        Map<String, Object> rolesNotACollection = new LinkedHashMap<>();
        rolesNotACollection.put("realm_access", Map.of("roles", "not-a-list"));
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(rolesNotACollection).isEmpty(),
                "a roles claim that is not a collection adds nothing");
        Map<String, Object> resourceNotAMap = new LinkedHashMap<>();
        resourceNotAMap.put("resource_access", "not-a-map");
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(resourceNotAMap).isEmpty());
        Map<String, Object> clientEntryNotAMap = new LinkedHashMap<>();
        clientEntryNotAMap.put("resource_access", Map.of("notenode_backend", "not-a-map"));
        assertTrue(RoleCarryingOidcUserService.authoritiesFromClaims(clientEntryNotAMap).isEmpty(),
                "a client entry that is not a map adds nothing");

        // Roles that are not strings, or are blank, are skipped - the shipped loop's own rule.
        Map<String, Object> mixedRoles = new LinkedHashMap<>();
        mixedRoles.put("realm_access", Map.of("roles", List.of("kept-role", "", 7)));
        assertEquals(Set.of("ROLE_KEPT-ROLE"), namesOf(RoleCarryingOidcUserService.authoritiesFromClaims(mixedRoles)),
                "only non-blank strings become authorities");
    }

    /** The compact-access-token half: a real base64url payload, a malformed one, and the padding helper's two ways. */
    @Test
    void theLoginCopyReadsACompactTokenPayloadAndRefusesOneItCannotReadWithoutThrowingAtTheCaller() {
        String payload = "{\"realm_access\":{\"roles\":[\"default-roles-notenode\",\"compact-role\"]}}";
        String paddedPayload = Base64.getUrlEncoder().encodeToString(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        String unpaddedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8));

        // Both arrive through the same call: base64url WITH padding (the helper's "nothing to add" line) and base64url
        // WITHOUT it (the helper's padding line), which is what a compact token actually carries.
        assertEquals(Set.of("ROLE_" + REALM_ROLE.toUpperCase(), "ROLE_COMPACT-ROLE"),
                namesOf(RoleCarryingOidcUserService.authoritiesForCompactToken("header." + paddedPayload + ".signature")),
                "a padded payload");
        assertEquals(Set.of("ROLE_" + REALM_ROLE.toUpperCase(), "ROLE_COMPACT-ROLE"),
                namesOf(RoleCarryingOidcUserService.authoritiesForCompactToken("header." + unpaddedPayload + ".signature")),
                "an unpadded payload - the shape a compact token really carries");

        // The refusals, each of which must ANSWER and not throw: the caller is a login in progress, and a refusal here
        // is "no role names added", which the shipped header promises and no test had run.
        assertTrue(RoleCarryingOidcUserService.authoritiesForCompactToken(null).isEmpty(), "no token");
        assertTrue(RoleCarryingOidcUserService.authoritiesForCompactToken("   ").isEmpty(), "a blank token");
        assertTrue(RoleCarryingOidcUserService.authoritiesForCompactToken("no-separators-here").isEmpty(),
                "a token with no payload segment");
        assertTrue(RoleCarryingOidcUserService.authoritiesForCompactToken("header.###not-base64###.signature").isEmpty(),
                "a payload that cannot be decoded adds nothing and throws nothing to the login");
        assertTrue(RoleCarryingOidcUserService.authoritiesForCompactToken("header."
                + Base64.getUrlEncoder().withoutPadding().encodeToString("{\"not\":\"json-shaped-as-a-token-payload\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8))
                + ".signature").isEmpty(), "a readable payload with no role claims adds nothing");
    }

    /** The seam's two remaining answers: a user that carries nothing new comes back unchanged, and one that carries a
     *  userInfo payload comes back with the roles ADDED to the userInfo still in place. */
    @Test
    void theLoginSeamAddsRolesToAUserAndHandstheUserBackUnchangedWhenTheTokenCarriesNone() {
        OidcIdToken roleCarryingToken = new OidcIdToken("made-up-id-token-never-verified-here", Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES),
                Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES), claimsWithRealmRoles(REALM_ROLE));
        OidcIdToken rolelessToken = new OidcIdToken("made-up-id-token-never-verified-here", Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES),
                Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES),
                Map.<String, Object>of("sub", "11111111-1111-1111-1111-111111111111"));

        OidcUser withoutRoles = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), rolelessToken);
        assertSame(withoutRoles, RoleCarryingOidcUserService.carryingKeycloakRoles(withoutRoles),
                "a token carrying no role names hands the SAME user back - the mapping adds nothing");

        OidcUser base = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), roleCarryingToken);
        OidcUser enriched = RoleCarryingOidcUserService.carryingKeycloakRoles(base);
        assertTrue(enriched.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet()).contains("ROLE_" + REALM_ROLE.toUpperCase()), "the role was added");
        assertFalse(enriched == base, "and it travelled into a new user object, not into the old one");

        // The line the seam answers when the framework already fetched a userinfo payload: the userInfo must survive
        // the enrichment. Built here rather than fetched, because a real OidcUserInfo is a network answer.
        OidcUser withUserInfo = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), roleCarryingToken,
                new OidcUserInfo(Map.of("sub", "11111111-1111-1111-1111-111111111111", "email", "someone@example.invalid")));
        OidcUser enrichedKeepingUserInfo = RoleCarryingOidcUserService.carryingKeycloakRoles(withUserInfo);
        assertTrue(enrichedKeepingUserInfo.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet()).contains("ROLE_" + REALM_ROLE.toUpperCase()));
        assertTrue(enrichedKeepingUserInfo.getUserInfo() != null, "the userInfo payload is still there");
        assertEquals("someone@example.invalid", enrichedKeepingUserInfo.getUserInfo().getClaim("email"));
    }

    /** The network half, run with a fabricated token and an issuer on port 1 where nothing listens: if the framework
     *  ever tried to reach out on this path, this test would fail on a connection instead of touching a login system. */
    @Test
    void theLoginEntryPointHalfRunsTheFrameworkAndThenAppliesTheSameRuleWithoutReachingAnIdentityProvider() {
        Map<String, Object> claims = claimsWithRealmRoles(REALM_ROLE);
        claims.put("iss", "http://127.0.0.1:1/realms/notenode");
        claims.put("iat", Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES).getEpochSecond());
        claims.put("exp", Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES).getEpochSecond());
        OidcIdToken idToken = new OidcIdToken("made-up-id-token-never-verified-here", Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES),
                Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES), claims);

        ClientRegistration registration = ClientRegistration.withRegistrationId("keycloak")
                .clientId("notenode_backend")
                .clientSecret("not-a-secret-never-used")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri("{baseUrl}/login/oauth2/code/keycloak")
                .scope("openid")
                .authorizationUri("http://127.0.0.1:1/authorization-endpoint-never-called")
                .tokenUri("http://127.0.0.1:1/token-endpoint-never-called")
                .jwkSetUri("http://127.0.0.1:1/jwks-endpoint-never-called")
                .build();

        // MEASURED AT THE FIRST COMPILE OF THIS FILE, not guessed (G19). Two findings, both from the jar this build
        // resolves: (1) Spring Security 7.1.2 has NO class named DefaultOAuth2AccessToken at all - `unzip -l` over
        // spring-security-oauth2-core-7.1.2.jar lists `OAuth2AccessToken` and its nested `TokenType` and no Default*
        // partner - and `javap` shows `OAuth2AccessToken` is itself a concrete class extending AbstractOAuth2Token
        // with the constructors (TokenType, String, Instant, Instant) and (TokenType, String, Instant, Instant,
        // Set<String>). The first draft of this line copied an interface-era constructor from 6.x and the compiler
        // answered "cannot find symbol". (2) `javap` over spring-security-oauth2-client-7.1.2.jar shows OidcUserRequest
        // takes (ClientRegistration, OAuth2AccessToken, OidcIdToken) or the same three plus a
        // java.util.Map<String,Object> of additional parameters - there is no List-of-scopes form, which is what the
        // first draft passed and what the compiler answered "List<E> does not conform to Map<String,Object>". The
        // scopes of this request already sit on the ClientRegistration built above, so the shipped three-argument
        // shape is used here.
        OAuth2AccessToken accessToken = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER,
                "made-up-access-token-never-used",
                Instant.now().minus(1, java.time.temporal.ChronoUnit.MINUTES),
                Instant.now().plus(1, java.time.temporal.ChronoUnit.MINUTES));

        org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest request =
                new org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest(registration, accessToken,
                        idToken);

        OidcUser loaded = new RoleCarryingOidcUserService().loadUser(request);

        assertTrue(loaded.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet()).contains("ROLE_" + REALM_ROLE.toUpperCase()),
                "the login path put the realm role on the caller, through the shipped loadUser and not through a seam");
        assertEquals(idToken, loaded.getIdToken(), "and it is still the same id token");
    }
}

package com.notenode.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * 2026-10-25 - pins the rule that makes the login path receive the Keycloak role names, and pins the capitalisation
 * that a role check has to ask for.
 *
 * The role name this phase was ruled on is the realm role {@code default-roles-notenode} (your word, 2026-10-25). The
 * app writes role authorities in capitals - the bearer path has done it that way since it existed, in
 * {@code KeycloakGrantedAuthoritiesConverter}, and this class repeats the same rule. The consequence is tested here
 * rather than argued: a check asking for the name as Keycloak spells it does NOT match what the app produced, and a
 * check asking for the capitalised form does. That is the trap named in docs/P5-PLAN.md, pinned so it cannot be
 * discovered later by a live 403.
 *
 * No network and no Keycloak: the seam under test is {@code RoleCarryingOidcUserService.carryingKeycloakRoles}, the
 * mapping half. The network half is the shipped {@code OidcUserService} it extends, which a unit test has no business
 * calling.
 */
class RoleCarryingOidcUserServiceTest {

    private static final String RULED_ROLE = "default-roles-notenode";

    private static OidcIdToken idTokenWith(Map<String, Object> claims) {
        Instant issuedAt = Instant.now();
        // Measured in the run that first took this test: DefaultOidcUser names the user from the sub claim and refuses
        // a missing one - every test of this class errored with "Attribute value for 'sub' cannot be null". A real ID
        // token always carries sub; it is supplied here so that what is under test is the role mapping and nothing else.
        Map<String, Object> claimsWithSubject = new java.util.HashMap<>(claims);
        claimsWithSubject.putIfAbsent("sub", "unit-test-subject");
        return new OidcIdToken("token-value-for-a-unit-test", issuedAt, issuedAt.plus(300, ChronoUnit.SECONDS),
                claimsWithSubject);
    }

    /** The authority the framework grants by itself, read out of the shipped jar as the constant OIDC_USER. */
    private static OidcUser userWith(OidcIdToken idToken) {
        return new DefaultOidcUser(List.of(new SimpleGrantedAuthority("OIDC_USER")), idToken);
    }

    private static boolean hasAuthority(OidcUser user, String authority) {
        return user.getAuthorities().stream().map(GrantedAuthority::getAuthority).anyMatch(authority::equals);
    }

    @Test
    void aRealmRoleInTheIdTokenArrivesAsTheCapitalisedAuthority() {

        OidcUser user = userWith(idTokenWith(Map.of("realm_access", Map.of("roles", List.of(RULED_ROLE)))));

        OidcUser carried = RoleCarryingOidcUserService.carryingKeycloakRoles(user);

        assertThat(carried.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .contains("OIDC_USER", "ROLE_DEFAULT-ROLES-NOTENODE");
    }

    @Test
    void aClientRoleUnderResourceAccessArrivesToo() {

        OidcUser user = userWith(idTokenWith(Map.of("resource_access", Map.of("notenode_backend",
                Map.of("roles", List.of("editor"))))));

        OidcUser carried = RoleCarryingOidcUserService.carryingKeycloakRoles(user);

        assertThat(carried.getAuthorities())
                .extracting(GrantedAuthority::getAuthority)
                .contains("OIDC_USER", "ROLE_EDITOR");
    }

    @Test
    void anIdTokenCarryingNoRoleNamesHandsTheUserBackUntouched() {

        OidcUser user = userWith(idTokenWith(Map.of("iss", "http://localhost:8081/realms/notenode")));

        OidcUser carried = RoleCarryingOidcUserService.carryingKeycloakRoles(user);

        // The same object, not a copy: this class adds roles or adds nothing, and it never removes what is there.
        assertThat(carried).isSameAs(user);
        assertThat(carried.getAuthorities()).extracting(GrantedAuthority::getAuthority).containsExactly("OIDC_USER");
    }

    @Test
    void aClaimOfTheWrongShapeAddsNothingAndThrowsNothing() {

        OidcUser user = userWith(idTokenWith(Map.of("realm_access", "not a map at all")));

        OidcUser carried = RoleCarryingOidcUserService.carryingKeycloakRoles(user);

        assertThat(carried).isSameAs(user);
    }

    @Test
    void theAuthorityWrittenIsNotTheNameKeycloakSpells() {

        OidcUser user = userWith(idTokenWith(Map.of("realm_access", Map.of("roles", List.of(RULED_ROLE)))));

        OidcUser carried = RoleCarryingOidcUserService.carryingKeycloakRoles(user);

        // Pinned so the trap cannot be re-introduced: a check written for the spelling Keycloak uses would look for
        // ROLE_default-roles-notenode, and this is the measurement that shows such a check matches nothing.
        assertThat(carried.getAuthorities()).extracting(GrantedAuthority::getAuthority)
                .doesNotContain("ROLE_" + RULED_ROLE)
                .contains("ROLE_" + RULED_ROLE.toUpperCase());
    }

    /** Builds a compact token shape - header.payload.signature in base64url - for the payload-reading tests. */
    private static String compactTokenWith(Map<String, Object> payloadClaims) {
        java.util.Base64.Encoder encoder = java.util.Base64.getUrlEncoder().withoutPadding();
        String header = encoder.encodeToString("{\"alg\":\"none\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        String payload;
        try {
            payload = encoder.encodeToString(new com.fasterxml.jackson.databind.ObjectMapper()
                    .writeValueAsBytes(payloadClaims));
        } catch (com.fasterxml.jackson.core.JsonProcessingException couldNotBuildOurOwnPayload) {
            throw new IllegalStateException(couldNotBuildOurOwnPayload);
        }
        return header + "." + payload + ".signature-not-checked-here";
    }

    @Test
    void theAccessTokenTheLoginExchangeDeliversIsReadToo() {

        // The claim shape this realm was MEASURED writing into an access token for a user account (the account you named
        // as holding the role): realm_access.roles carrying the built-in names plus default-roles-notenode. Read live on
        // 2026-10-25; reproduced here as data so the reading half of this class is tested, not assumed.
        String compact = compactTokenWith(Map.of("realm_access",
                Map.of("roles", List.of("offline_access", "uma_authorization", RULED_ROLE))));

        assertThat(RoleCarryingOidcUserService.authoritiesForCompactToken(compact))
                .extracting(GrantedAuthority::getAuthority)
                .contains("ROLE_DEFAULT-ROLES-NOTENODE", "ROLE_OFFLINE_ACCESS", "ROLE_UMA_AUTHORIZATION");
    }

    @Test
    void aValueThatIsNotACompactTokenAddsNothingAndThrowsNothing() {

        assertThat(RoleCarryingOidcUserService.authoritiesForCompactToken("not a compact token"))
                .isEmpty();
        assertThat(RoleCarryingOidcUserService.authoritiesForCompactToken(null)).isEmpty();
        assertThat(RoleCarryingOidcUserService.authoritiesForCompactToken("")).isEmpty();
        // A payload that decodes but is not a JSON object: the login must not break over a claim this class cannot read.
        assertThat(RoleCarryingOidcUserService.authoritiesForCompactToken("aGVsbG8ud29ybGQubm90L2pzb24")).isEmpty();
    }

    @Test
    void theBearerPathWritesTheSameAuthorityForTheSameRoleName() {

        // Both paths must hand over the same string or one gate cannot cover both. The bearer path is the working
        // converter; the login path is the class above; the two are compared here rather than assumed equal.
        Map<String, Object> claims = Map.of("realm_access", Map.of("roles", List.of(RULED_ROLE)));
        OidcIdToken idToken = idTokenWith(claims);

        // The shipped Jwt is built through its constructor in this version - measured with javap over
        // spring-security-oauth2-jose-7.1.1.jar: there is no static withHeaders, and the builder starts at
        // withTokenValue and takes headers and claims as Consumers.
        // Measured in the run that first took this test: the shipped Jwt refuses an empty header map - "headers cannot
        // be empty" - so one header entry is supplied, the kind a signed token carries.
        Map<String, Object> jwtHeaders = Map.of("alg", "RS256");
        org.springframework.security.oauth2.jwt.Jwt jwt = new org.springframework.security.oauth2.jwt.Jwt(
                "token-value-for-a-unit-test", Instant.now(), Instant.now().plus(300, ChronoUnit.SECONDS),
                jwtHeaders, claims);

        List<String> fromBearerPath = new KeycloakGrantedAuthoritiesConverter()
                .convert(jwt).stream().map(GrantedAuthority::getAuthority).toList();
        List<String> fromLoginPath = RoleCarryingOidcUserService.authoritiesForToken(idToken).stream()
                .map(GrantedAuthority::getAuthority).toList();

        assertThat(fromBearerPath).containsExactly("ROLE_DEFAULT-ROLES-NOTENODE");
        assertThat(fromLoginPath).containsExactly("ROLE_DEFAULT-ROLES-NOTENODE");
    }
}

package com.notenode.backend.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import com.notenode.backend.config.KeycloakGrantedAuthoritiesConverter;

/**
 * NEW 2026-10-25 - the permission gate's own two halves, pinned: the authority string the gate asks for, and the body
 * the filter chain answers a refusal with.
 *
 * WHAT THIS HARNESS IS, and what it cannot see. No filter chain runs here and nothing in this file travels through the
 * running stack. What this room holds is (a) the handler {@code SecurityConfig} wires as the access denied handler,
 * called the way {@code ExceptionTranslationFilter} calls it - the exception handed over is the real
 * {@link AuthorizationDeniedException} that {@code AuthorizationFilter} throws (measured with javap over
 * spring-security-web-7.1.1.jar, class {@code AuthorizationFilter}, offset 130: it constructs
 * {@code AuthorizationDeniedException(String, AuthorizationResult)}), and (b) the authorization manager the rule
 * builds. Which caller the filter chain sends to a handler and which it sends to the authentication entry point - an
 * anonymous caller stays a 401 - is shipped framework behaviour, measured over the jar and re-read live on the stack by
 * the anonymous smoke reading; it is not something this file can show, and no claim in this file rests on it. The live
 * proof against the two real Keycloak accounts is a live reading and it is recorded where it was taken.
 *
 * WHY THE MANAGER BELOW IS THE ONE THE RULE USES, measured and not assumed:
 * {@code authorizeHttpRequests(...)....hasAuthority(String)} calls {@code AuthorizationManagerFactory.hasAuthority}
 * (javap over spring-security-config-7.1.1.jar, class {@code AuthorizeHttpRequestsConfigurer$AuthorizedUrl}, offset 6),
 * and the shipped builder behind that factory calls {@code AuthorityAuthorizationManager.hasAuthority(String)} directly
 * (javap over spring-security-web-7.1.1.jar, class
 * {@code RequestMatcherDelegatingAuthorizationManager$Builder$AuthorizedUrl}, offsets 2-5). The object below is that
 * same shipped factory call; the only thing written by hand is the authority STRING the gate is handed, which is
 * exactly the thing the named trap is about. The type parameter is whatever the framework passes to the rule; this
 * manager never reads it, so a mock request is enough to call it.
 */
class NotAuthorizedAccessDeniedHandlerTest {

    /** The realm role the gate is ruled on, spelled the way Keycloak spells it. */
    private static final String RULED_ROLE = "default-roles-notenode";

    private static MockHttpServletResponse refuse(String path) throws Exception {
        NotAuthorizedAccessDeniedHandler handler = new NotAuthorizedAccessDeniedHandler();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.setRequestURI(path);
        MockHttpServletResponse response = new MockHttpServletResponse();
        AccessDeniedException thrownByTheFilterChain =
                new AuthorizationDeniedException("measured refusal", new AuthorizationDecision(false));
        handler.handle(request, response, thrownByTheFilterChain);
        return response;
    }

    private static TestingAuthenticationToken callerWith(String... authorities) {
        Collection<GrantedAuthority> granted = new ArrayList<>();
        for (String authority : authorities) {
            granted.add(new SimpleGrantedAuthority(authority));
        }
        return new TestingAuthenticationToken("a-caller", "credentials", granted);
    }

    /** A bearer token shaped like the ones this realm answers with: realm_access.roles naming the ruled role. */
    private static Jwt tokenWithRealmRoles(String... roles) {
        Instant now = Instant.now();
        Map<String, Object> claims = roles.length == 0
                ? Map.of("iss", "http://localhost:8081/realms/notenode")
                : Map.of("realm_access", Map.of("roles", List.of(roles)));
        return new Jwt("a-token-value-for-a-unit-test", now, now.plus(300, ChronoUnit.SECONDS),
                Map.of("alg", "RS256"), claims);
    }

    private static AuthorityAuthorizationManager<MockHttpServletRequest> gate() {
        return AuthorityAuthorizationManager.hasAuthority(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY);
    }

    // ---------------------------------------------------------------------------------------------
    // Half 1: the refusal body - 403, the one error shape, detail carrying the ruled sentence.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aRefusalAtThisLevelIsAnswered403InTheOneErrorShape() throws Exception {

        MockHttpServletResponse response = refuse("/notenodes/active");
        String body = response.getContentAsString();
        List<String> fieldOrder = new ArrayList<>();
        new com.fasterxml.jackson.databind.ObjectMapper().readTree(body).fieldNames().forEachRemaining(fieldOrder::add);

        // Printed before every assertion, so a failing pin cannot lose the measurement it is judged on.
        System.out.println("MEASURED_403 status=" + response.getStatus());
        System.out.println("MEASURED_403 contentType=" + response.getContentType());
        System.out.println("MEASURED_403 bytes=" + response.getContentAsByteArray().length);
        System.out.println("MEASURED_403 body=" + body);
        System.out.println("MEASURED_403 fieldOrder=" + fieldOrder);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.FORBIDDEN.value());
        assertThat(response.getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);

        // The same four properties every other refusal of this app answers with: no hand-written map, no fifth field,
        // and no type property - spring-web's own ProblemDetail mixin is where this shape comes from.
        assertThat(fieldOrder).containsExactly("detail", "instance", "status", "title");
        assertThat(body).isEqualTo(
                "{\"detail\":\"Not authorized\",\"instance\":\"/notenodes/active\",\"status\":403,\"title\":\"Forbidden\"}");
    }

    @Test
    void theTitleIsTheFrameworksOwnReasonPhraseAndNotOneWrittenHere() throws Exception {
        // Nothing in the handler names a title or a status. ProblemDetail.getTitle() resolves the reason phrase of the
        // status it was built with - the same route ApiProblemAdvice's "Unauthorized", "Not Found" and "Internal Server
        // Error" titles come by (measured over spring-web-7.0.9.jar: getTitle() answers
        // HttpStatus.resolve(status).getReasonPhrase() while the title field is null).
        String body = refuse("/notes/inactive").getContentAsString();
        assertThat(body).contains("\"title\":\"Forbidden\"").contains("\"instance\":\"/notes/inactive\"");
    }

    @Test
    void everyRefusedPathIsNamedAsTheInstanceOfItsOwnRefusal() throws Exception {
        for (String path : List.of("/check-auth", "/notes/parent/c0b38e2c-b7fb-49f9-a55d-68e876a00d2a",
                "/notesHistory/dba2c8c7-367e-4f2e-89e0-5cadc7988825", "/this-route-does-not-exist")) {
            String body = refuse(path).getContentAsString();
            assertThat(body).contains("\"detail\":\"Not authorized\"").contains("\"instance\":\"" + path + "\"");
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Half 2: the authority string. The named trap is one test, and both spellings are read.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theAuthorityTheGateAsksForIsTheCapitalisedSpellingThisAppWrites() {

        // Pinned as a string first: this app writes ROLE_ plus the role name in capitals.
        // KeycloakGrantedAuthoritiesConverter has done it that way since it existed, and
        // RoleCarryingOidcUserServiceTest pins the login copy of the same rule to the same output.
        assertThat(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY)
                .isEqualTo("ROLE_" + RULED_ROLE.toUpperCase())
                .isNotEqualTo("ROLE_" + RULED_ROLE);

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notenodes/active");
        TestingAuthenticationToken callerHoldingTheRole =
                callerWith(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY);

        assertThat(gate().authorize(() -> callerHoldingTheRole, request).isGranted()).isTrue();

        // The trap, run through the shipped spelling it names: hasRole("default-roles-notenode") looks for
        // ROLE_default-roles-notenode, and a caller who DOES hold the role is refused by it. A gate written that way
        // would refuse every caller in the realm, which is the failure this pin exists to keep out.
        AuthorityAuthorizationManager<MockHttpServletRequest> spelledTheKeycloakWay =
                AuthorityAuthorizationManager.hasRole(RULED_ROLE);
        assertThat(spelledTheKeycloakWay.authorize(() -> callerHoldingTheRole, request).isGranted()).isFalse();

        // The same manager's hasRole route works when the name is already the capitalised one this app writes, which is
        // the reading that shows the difference is the spelling and not the manager.
        assertThat(AuthorityAuthorizationManager.<MockHttpServletRequest>hasRole(RULED_ROLE.toUpperCase())
                .authorize(() -> callerHoldingTheRole, request).isGranted()).isTrue();
    }

    @Test
    void aCallerWhoseTokenCarriesNoRoleIsRefusedByTheGate() {

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notenodes/active");

        // The shape the account notenodeinvalid answers with: no realm_access claim at all.
        TestingAuthenticationToken callerWithoutRoles = callerWith("OIDC_USER");
        assertThat(gate().authorize(() -> callerWithoutRoles, request).isGranted()).isFalse();

        TestingAuthenticationToken anonymousLikeCaller = callerWith();
        assertThat(gate().authorize(() -> anonymousLikeCaller, request).isGranted()).isFalse();
    }

    @Test
    void theBearerPathProducesExactlyTheAuthorityTheGateReads() {

        Collection<GrantedAuthority> fromARoleCarryingToken =
                new KeycloakGrantedAuthoritiesConverter().convert(tokenWithRealmRoles(RULED_ROLE, "offline_access"));
        assertThat(fromARoleCarryingToken).extracting(GrantedAuthority::getAuthority)
                .contains(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY);

        Collection<GrantedAuthority> fromARolelessToken =
                new KeycloakGrantedAuthoritiesConverter().convert(tokenWithRealmRoles());
        assertThat(fromARolelessToken).isEmpty();

        // Both halves joined at the seam the gate actually reads: the authorities the bearer path produces are the
        // authorities the rule is asked about. The login path's copy of the same rule is pinned in
        // RoleCarryingOidcUserServiceTest, which pins the same capitalised output.
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notenodes/active");
        TestingAuthenticationToken bearerCaller = callerWith(
                fromARoleCarryingToken.stream().map(GrantedAuthority::getAuthority).toArray(String[]::new));
        TestingAuthenticationToken rolelessCaller = callerWith(
                fromARolelessToken.stream().map(GrantedAuthority::getAuthority).toArray(String[]::new));

        assertThat(gate().authorize(() -> bearerCaller, request).isGranted()).isTrue();
        assertThat(gate().authorize(() -> rolelessCaller, request).isGranted()).isFalse();
    }
}

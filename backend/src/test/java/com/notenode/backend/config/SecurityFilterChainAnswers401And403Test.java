package com.notenode.backend.config;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.controller.NoteController;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.web.ApiProblemAdvice;
import com.notenode.backend.web.NotAuthorizedAccessDeniedHandler;

/*
 * ASK 91 ruled "(a)" (2026-11-05): THE FIRST TEST IN THIS REPOSITORY THAT RUNS THE APP'S OWN SECURITY FILTER
 * CHAIN. Row L2 of docs/LEFTOVERS-PLAN.md.
 *
 * WHAT WAS NEVER PROVEN BEFORE THIS FILE. Every web test here runs MockMvcBuilders.standaloneSetup - measured at
 * this act: 14 call sites across 12 controller test files, zero @SpringBootTest, zero @WebMvcTest, zero
 * @DataJpaTest, and the shared harness helper com.notenode.backend.HarnessPageable says so in its own header ("no
 * application context"). A standalone MockMvc installs NO security filter chain. So the file that decides who may
 * call what - config/SecurityConfig.java - had NO test over it, and the JaCoCo baseline taken one ask earlier
 * (ASK 90, docs/LEFTOVERS-PLAN.md section 9) measured that as 0 of its 21 lines covered. Its rules - the realm
 * role gate, the capitalised authority spelling, 403 for a signed-in caller who lacks the role, 401 for an
 * anonymous one, /login/** open - were provable only by reading the file.
 *
 * WHAT THIS HARNESS IS, AND WHY IT IS NOT @WebMvcTest OR @SpringBootTest.
 *  - @SpringBootTest would boot the whole application, which wants a DataSource (the live postgres) and builds a
 *    JwtDecoder pointed at the live Keycloak issuer. That is a database act and a network act, and neither is this
 *    session's hand. @WebMvcTest is not available on this machine at all: measured over the jars this build
 *    resolves, spring-boot-test-autoconfigure-4.1.2 carries no web slice (its own test packages are
 *    OnFailureConditionReport / OverrideAutoConfiguration / json - 22 classes, no MockMvc), the last @WebMvcTest
 *    class on disk sits in the 3.1.4 and 3.5.16 jars, and Boot 4 moved the annotation elsewhere - the string
 *    org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest appears on this machine only inside another
 *    jar's META-INF/spring/...imports file. Asking for it would need a SECOND fetch, which is its own ask.
 *    Re-read 19 Dec 2026 at this stop, 0 word above rewritten: spring-boot-test-autoconfigure-4.2.0.jar answers
 *    the same -- a jar-listing grep answers 0 autoconfigure/web entries and 0 MockMvc -- and the local repository
 *    holds 0 spring-boot-webmvc-test / spring-boot-starter-webmvc-test jar at 4.2.0 (only a 4.1.3 folder each),
 *    so the second-fetch ruling stands on today's 4.2.0 tree (backend/pom.xml:32) too.
 *  - What needs no fetch is already here. SecurityConfig is a plain @Configuration whose bean method takes an
 *    HttpSecurity and a ClientRegistrationRepository, so this file starts a small AnnotationConfigApplicationContext
 *    over SecurityConfig itself, lets the shipped framework build the chain the shipped framework builds, and takes
 *    out the bean the shipped web application itself uses - "springSecurityFilterChain", a FilterChainProxy.
 *  - That chain is then applied to a standalone MockMvc built over the REAL NoteController with its service mocked,
 *    through spring-security-test's springSecurity(Filter) (measured with javap over spring-security-test-7.1.2.jar:
 *    springSecurity() and springSecurity(jakarta.servlet.Filter) are the two public members of
 *    SecurityMockMvcConfigurers). The request carries an ordinary "Authorization: Bearer" header, so the chain's
 *    own JwtAuthenticationFilter, the chain's own JwtAuthenticationConverter bean and the app's own
 *    KeycloakGrantedAuthoritiesConverter all run before the gate judges - which is the whole point of the file.
 *
 * THE THREE BEANS THIS FILE SUPPLIES, and what each is not.
 *  - A ClientRegistrationRepository. The shipped app gets one from Boot's OAuth2 client auto-configuration reading
 *    src/main/resources/application.yaml (registration id 'keycloak'); a slice context has no such
 *    auto-configuration, so one is registered here with the same id and obviously fake endpoint URIs pointing at
 *    port 1, where nothing listens. It is never contacted: SecurityConfig only hands it to
 *    OidcClientInitiatedLogoutSuccessHandler, and no logout and no authorization redirect is performed here.
 *  - A JwtDecoder STUB that maps two made-up bearer strings to two made-up tokens and throws for anything else.
 *    The shipped app has a real one (Boot builds it from
 *    spring.security.oauth2.resourceserver.jwt.issuer-uri). The stub replaces ONLY the signature check and the
 *    network fetch behind it: the token it returns is fabricated here, the conversion of that token into
 *    authorities is the app's own code, and the gate that judges those authorities is the app's own rule. Nothing
 *    in this file can pass a forged token into the shipped application - the stub lives in this test context only.
 *    If a bearer string this file did not write ever reaches it, it goes red loudly instead of reaching a network
 *    quietly.
 *  - The credentials of the fifth test are handed in directly, not through a token, because that test is about the
 *    SPELLING of an authority and has no business pretending a token produced it.
 *
 * MEASURED WHILE THIS FILE WAS BUILT, recorded rather than hidden (G19). The first take did not compile and then
 * went 6 / 2 / 0. (1) ClientRegistration.Builder has no redirectUriTemplate and no jwkSetUrl in 7.1.2 - javap
 * answers redirectUri and jwkSetUri. (2) FilterChainProxy has no no-argument getFilters() in 7.1.2 - javap answers
 * getFilters(HttpServletRequest), getFilters(String) and getFilterChains(); this file counts chains. (3) A bearer
 * case that asked for the role through SecurityMockMvcRequestPostProcessors.jwt() answered 403, because that
 * post-processor FABRICATES the principal and its authorities and never runs this chain's JwtAuthenticationConverter
 * - the claim "the converter wrote the right authority" cannot be made from it, so the two role cases below were
 * moved onto a real bearer header. (4) The '/login/**' case answered 302 and not the 404 first drafted here:
 * '/login/oauth2/code/keycloak' is the shipped OAuth2 login processing address, so the chain answers it with its
 * own login machinery instead of sending it to the web layer. The assertion now pins the measured answer. (5) The
 * empty-page fixture first written as Page.empty() could not be WRITTEN OUT by the harness: 500 with
 * HttpMessageNotWritableException "Could not write JSON: (was java.lang.UnsupportedOperationException)". The gate
 * had already let the request through and the handler had already run - the failure was in the harness's own JSON
 * writing, so the fixture is now the PageImpl/PageRequest shape this repository's list tests already pass with.
 * The number that test asserts is 200, and it is 200 now.
 *
 * WHAT IT CANNOT PROVE, said rather than implied. It proves what the app's own filter chain answers when it is
 * asked about an address in this process, offline, with a fabricated token. It does not prove the live backend's
 * answer (that belongs to scripts/shapes.sh and scripts/smoke.sh and to a browser), it does not prove a real
 * Keycloak token carries the realm role - the signature step is replaced by the stub above - and it proves nothing
 * about the service behind the gate: that service is a mock and a mock never touches a row.
 */
class SecurityFilterChainAnswers401And403Test {

    /** One address, one read, the app's own list path. Chosen because it sits behind the gate AND has a handler in
     *  the controller this file builds, so "the gate let it through" and "the handler ran" can be told apart. */
    private static final String PARENT_URI = "/notes/parent/11111111-1111-1111-1111-111111111111";

    /** The authority the gate asks for, read from the one place that spells it - not copied here. */
    private static final String REQUIRED = NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY;

    /** The two bearer strings this file is allowed to use. They are labels, not tokens: the stub decoder below
     *  turns each one into a fabricated Jwt carrying the realm_access claim the matching case is about. */
    private static final String BEARER_WITH_THE_REALM_ROLE = "made-up-bearer-carries-default-roles-notenode";
    private static final String BEARER_WITH_ANOTHER_ROLE = "made-up-bearer-carries-some-other-role";

    private static AnnotationConfigApplicationContext context;
    private static ChainHolder chain;

    /** Small holder so a failure can name what the harness actually found instead of a bare bean lookup.
     *  'chains' is the measured word for what FilterChainProxy holds: getFilterChains(), a list of
     *  SecurityFilterChain. In 7.1.2 there is no no-argument getFilters() - a name invented here did not compile,
     *  on the first take of this file. */
    private record ChainHolder(FilterChainProxy filterChainProxy, int chains) { }

    @BeforeAll
    static void buildTheAppsOwnChain() {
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

        final Map<String, Jwt> madeUpTokens = Map.of(
                BEARER_WITH_THE_REALM_ROLE, tokenCarryingRealmRoles("default-roles-notenode"),
                BEARER_WITH_ANOTHER_ROLE, tokenCarryingRealmRoles("some-other-role"));

        context = new AnnotationConfigApplicationContext();
        context.register(SecurityConfig.class);
        context.registerBean(ClientRegistration.class, () -> registration);
        context.registerBean(InMemoryClientRegistrationRepository.class,
                () -> new InMemoryClientRegistrationRepository(registration));
        context.registerBean(JwtDecoder.class, () -> bearer -> {
            Jwt token = madeUpTokens.get(bearer);
            if (token == null) {
                throw new IllegalStateException("SecurityFilterChainAnswers401And403Test was handed a bearer string "
                        + "it did not write; this stub never contacts a network and never verifies a signature");
            }
            return token;
        });
        context.refresh();

        FilterChainProxy proxy = context.getBean("springSecurityFilterChain", FilterChainProxy.class);
        chain = new ChainHolder(proxy, proxy.getFilterChains().size());
    }

    @AfterAll
    static void closeTheContext() {
        if (context != null) {
            context.close();
        }
    }

    private MockMvc mvcOver(NoteService service) {
        NoteController controller = new NoteController();
        ReflectionTestUtils.setField(controller, "noteService", service);
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .apply(springSecurity(chain.filterChainProxy()))
                .build();
    }

    /** A fabricated bearer token in the claim shape Keycloak writes: realm_access.roles. Fresh timestamps, so no
     *  validator in the chain can call it stale for a reason nobody meant to test. */
    private static Jwt tokenCarryingRealmRoles(String... roles) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        claims.put("preferred_username", "notenodedemo");
        claims.put("realm_access", Map.of("roles", List.of(roles)));
        Instant now = Instant.now();
        return new Jwt("made-up-token-never-verified-here", now.minus(1, ChronoUnit.MINUTES),
                now.plus(5, ChronoUnit.MINUTES), Map.of("alg", "RS256", "typ", "JWT"), claims);
    }

    private NoteService serviceAnsweringAnEmptyPage() {
        NoteService service = mock(NoteService.class);
        // The page fixture is the shape this repository's list tests already use and already pass with (measured:
        // NoteAttachmentListFilterTest returns new PageImpl<>(List.of(...), PageRequest.of(0, 50), n)). The first
        // take here used Page.empty() and the ANSWER could not be written - measured as HttpMessageNotWritableException:
        // "Could not write JSON: (was java.lang.UnsupportedOperationException)", cause
        // tools.jackson.databind.DatabindException - which is a fact about serializing an empty Page in a standalone
        // harness, not a fact about the gate. A PageRequest written out is what this harness can write.
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(
                new PageImpl<>(List.<Note>of(), PageRequest.of(0, 50), 0));
        return service;
    }

    @Test
    void theHarnessCarriesTheChainTheShippedApplicationUses() {
        // The harness proves its own shape first: the bean the shipped web application uses is here, and it holds at
        // least one security filter chain. If this is ever 0, every assertion below proves nothing.
        org.junit.jupiter.api.Assertions.assertTrue(chain.chains() > 0,
                "springSecurityFilterChain answered 0 chains - the harness is broken, not the gate");
    }

    @Test
    void anAnonymousCallerIsRefusedBeforeTheHandlerRuns() throws Exception {
        NoteService service = serviceAnsweringAnEmptyPage();

        // Measured here, and it agrees with what the live stack has always answered (docs/baseline/smoke-*-anonymous
        // pairs, and the L15 finding about GET /check-auth): an anonymous refusal goes to the authentication entry
        // point, not to the 403 handler - which is exactly what SecurityConfig's own comment claims about
        // ExceptionTranslationFilter asking isAnonymous first.
        mvcOver(service).perform(get(PARENT_URI))
                .andExpect(status().isUnauthorized());

        verify(service, never()).getAllNotesFromParent(any(), any(), any());
    }

    @Test
    void aBearerTokenCarryingTheRealmRolePassesTheGateAndReachesTheHandler() throws Exception {
        NoteService service = serviceAnsweringAnEmptyPage();

        // The end-to-end agreement this repository has never tested: Keycloak writes 'default-roles-notenode',
        // KeycloakGrantedAuthoritiesConverter writes ROLE_ plus the name in CAPITALS, and the gate asks for
        // NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY. All three run here, in the chain, in that order.
        mvcOver(service).perform(get(PARENT_URI).header("Authorization", "Bearer " + BEARER_WITH_THE_REALM_ROLE))
                .andExpect(status().isOk());

        // The gate let it through AND the handler ran: the mock was asked, with the identifier parsed.
        verify(service).getAllNotesFromParent(any(UUID.class), any(), any());
    }

    @Test
    void aBearerTokenCarryingAnotherRoleIsAnswered403InTheOneErrorShape() throws Exception {
        NoteService service = serviceAnsweringAnEmptyPage();

        mvcOver(service).perform(get(PARENT_URI).header("Authorization", "Bearer " + BEARER_WITH_ANOTHER_ROLE))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.detail").value(NotAuthorizedAccessDeniedHandler.NOT_AUTHORIZED_DETAIL))
                .andExpect(jsonPath("$.instance").value(PARENT_URI));

        verify(service, never()).getAllNotesFromParent(any(), any(), any());
    }

    @Test
    void theSpellingKeycloakUsesIsNotTheSpellingTheGateAsksFor() throws Exception {
        NoteService service = serviceAnsweringAnEmptyPage();

        // The trap SecurityConfig's comment names, measured instead of asserted from the comment: the check is
        // hasAuthority on the STRING this app writes. A principal carrying the lowercase spelling - the spelling
        // Keycloak itself uses - is refused, even though it carries the role in every other sense.
        mvcOver(service).perform(get(PARENT_URI).with(jwt().authorities(new SimpleGrantedAuthority(
                        "ROLE_" + REQUIRED.substring("ROLE_".length()).toLowerCase()))))
                .andExpect(status().isForbidden());

        verify(service, never()).getAllNotesFromParent(any(), any(), any());
    }

    @Test
    void theLoginAddressIsNotRefusedByTheGate() throws Exception {
        NoteService service = serviceAnsweringAnEmptyPage();

        // '/login/**' is permitAll() in SecurityConfig. Measured: this address answers 302, not 401 and not 403 -
        // '/login/oauth2/code/keycloak' is the shipped OAuth2 login processing address, so the chain answers it with
        // its own login machinery instead of sending it to the web layer. The claim this test owns is therefore the
        // narrow one the gate is answerable for: the gate did NOT refuse it. Where the 302 goes is a live-stack
        // question this file does not answer.
        mvcOver(service).perform(get("/login/oauth2/code/keycloak"))
                .andExpect(status().is3xxRedirection());

        verify(service, never()).getAllNotesFromParent(any(), any(), any());
    }
}

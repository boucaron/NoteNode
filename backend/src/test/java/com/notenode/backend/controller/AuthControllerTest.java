package com.notenode.backend.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.dto.UserIdentityResponse;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P5.9 commit C2 - the FIRST test file this backend has for /check-auth (no AuthControllerTest existed before this
 * commit). It exists because commit C2 MOVES the two refusal bodies of this endpoint (the user's B1 ruling,
 * logs/p5_f637_answer_A2_B1_verbatim.txt: "/check-auth IS IN THE RUNG"), and a moved answer is not allowed to be a
 * claim: it is pinned here byte for byte, with the body itself PRINTED off the response object so the record can save it.
 *
 * WHAT THIS HARNESS IS, and what it cannot see (the same G46 statement the other two controller files carry):
 * MockMvcBuilders.standaloneSetup over the REAL AuthController with ApiProblemAdvice installed through
 * setControllerAdvice - which standaloneSetup does NOT do on its own (measured at C1, logs/p5_f649_gate6_c1_red.txt: the
 * whole suite answered 55 / 0 / 0 with the OLD bodies while the advice class already existed). This controller has NO
 * injected field, so nothing travels in through ReflectionTestUtils - the harness is one line shorter than the other two
 * for that reason, not by taste.
 *
 * THE SECURITY HALF IS NOT EVIDENCED HERE AND IS NOT CLAIMED: standaloneSetup runs NO filter chain, so
 * ExceptionTranslationFilter - the piece that turns an authentication failure into a 401 or 403 in the shipped app - is
 * not in this room at all. What IS in the room is the MVC layer: the principal the controller's Authentication parameter
 * is filled with, the two throws, and the shape the advice answers them with. HOW that parameter is filled was MEASURED
 * here and not assumed: MockMvc resolves it through ServletRequestMethodArgumentResolver because
 * org.springframework.security.core.Authentication IS a java.security.Principal, so
 * MockHttpServletRequestBuilder.principal(...) is enough and spring-security-test was NOT added (no install, no new
 * dependency, G30). The test below that names the Bearer branch is the witness that the resolution really happened: a
 * principal that never arrived would answer the OTHER sentence ("User is not authenticated") and this file would read
 * that difference as a failure.
 *
 * THE PRINTS IN THIS FILE ARE NOT NOISE, and they are why this file differs from the other two. B1 moves a line the
 * capture pair records (GET /check-auth, 401, 52 B, canonical hash d2e8196e8cd1a875,
 * docs/baseline/auth-shapes-20261024-p5.12.txt). A moved probe is DATA, proved off SAVED BODIES and never off a probe
 * line (G27 / G55 / G56), so the new body has to exist as BYTES IN A FILE. The MEASURED_CHECKAUTH lines below are printed
 * straight off the response object - status, content type, the raw byte count the response actually holds, and the body -
 * BEFORE any assertion, so a failing pin cannot lose the measurement, and they are what the saved-body file is copied
 * from. Nothing in that file is typed by hand.
 *
 * NONE OF THIS IS LIVE. Backend 3736 (CreationDate 24/10/2026 14:17:31) serves the classes it loaded before this advice
 * and before these throws existed, so every number in this file is a HARNESS number: the shipped /check-auth line on the
 * wire stays 401 / 52 B / d2e8196e8cd1a875 until the rung's restart, which is the user's word alone.
 */
class AuthControllerTest {

    private static final String CHECK_AUTH = "/check-auth";

    /* DATED 18 Dec 2026 - FINISH OF ROW 1 (the allowed-origin half of `AuthController.redirectLocationFor`, owner's
     * word "implement all of it"). `AuthController` now takes the allowed-origin list as a constructor argument, and
     * `standaloneSetup` builds NO Spring context, so no `@Value` fires in this room: the harness names the list
     * itself. THE HARNESS DEFAULT IS `http://localhost:3000` - a configured origin DELIBERATELY NOT naming 5173, so
     * every refusal row committed in this file (and in the two row-1 sibling files) keeps its meaning "that host is
     * not configured" in a world where an allow-list exists. Every row that NEEDS a configured origin builds its own
     * MockMvc with its own NAMED list (`mvcWithAllowedOrigins`), so 0 row here depends on application.yaml, a
     * profile, or an environment variable. THE HEADER OF THIS FILE says this controller carries no injected field -
     * true until 18 Dec 2026, kept as written; this block is the correction. */
    private static final List<String> HARNESS_ALLOWED_ORIGINS = List.of("http://localhost:3000");

    private MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new AuthController(HARNESS_ALLOWED_ORIGINS))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /** THE SAME HARNESS, WITH THE ALLOWED-ORIGIN LIST NAMED BY THE ROW THAT ASKS - see the dated block above. */
    private MockMvc mvcWithAllowedOrigins(List<String> origins) {
        return MockMvcBuilders.standaloneSetup(new AuthController(origins))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /**
     * Printed off the response object BEFORE any assertion: status, content type, the raw byte length, the body.
     *
     * The throws on this signature is a MEASUREMENT and not a taste (G36 / G50). The first take of this file chained
     * `.andExpect(...)` straight onto the MvcResult and the run answered exit 1 with FOUR "cannot find symbol"
     * errors (C:/msys64/tmp/p5_f660a_testcompile_c2.txt, KEPT): in spring-test 7.0.9 `perform` returns
     * ResponseActions and MvcResult carries no andExpect. The fixed file then failed testCompile a SECOND time -
     * C:/msys64/tmp/p5_f662a_test_run_c2.txt, "unreported exception java.io.UnsupportedEncodingException; must be
     * caught or declared to be thrown" at line 75 - and javap over spring-test 7.0.9 answers WHY
     * (C:/msys64/tmp/p5_f662b_javap_mockhttpresp.txt, javap exit 0, grep -c answering 2): BOTH surviving overloads,
     * `getContentAsString()` and `getContentAsString(java.nio.charset.Charset)`, declare that exception, while the
     * old `getContentAsString(String)` overload is GONE (2 matches, neither taking a String). So the throw is declared
     * rather than caught-and-swallowed: swallowing it would lose the very body this file exists to save, and
     * `andDo`'s own ResultHandler.handle declares Exception, so declaring it is what the shipped API asks for.
     */
    private static void measure(String label, MvcResult r) throws java.io.UnsupportedEncodingException {
        System.out.println("MEASURED_CHECKAUTH " + label
                + " | status=" + r.getResponse().getStatus()
                + " | contentType=" + r.getResponse().getContentType()
                + " | bytes=" + r.getResponse().getContentAsByteArray().length
                + " | body=" + r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /**
     * THE BRANCH AN UNAUTHENTICATED CALL LANDS ON: no principal at all. The controller throws
     * UnauthorizedException("User is not authenticated") - the SAME sentence it wrote in a hand-built Map for the whole
     * phase - and the advice answers it as the ProblemDetail. THE SENTENCE IS NOT REWRITTEN: C2 folds SHAPE (ruling A,
     * logs/p5_f614_answer_item1_A_verbatim.txt) and the only two sentences this rung rewrites are the two upload
     * refusals, which move in C3.
     */
    @Test
    void checkAuthWithNoPrincipalAtAllAnswers401WithTheProblemDetailDetail() throws Exception {
        mvc().perform(get(CHECK_AUTH))
                .andDo((MvcResult r) -> measure("null-principal", r))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(CHECK_AUTH))
                .andExpect(jsonPath("$.detail").value("User is not authenticated"))
                .andExpect(jsonPath("$.type").doesNotExist());
    }

    /**
     * THE BRANCH A BEARER-AUTHENTICATED REQUEST ACTUALLY LANDS ON: authenticated, but NOT an OAuth2AuthenticationToken.
     * This is the branch the capture pair records today at 52 B, so the WHOLE BODY is pinned character for character and
     * the byte count is printed above - the canonical hash of this exact body, computed with scripts/shapes.sh's OWN
     * method (jq -Sc ., then the timestamp mask, then sha256, first 16 hex), is saved beside the body in the C2
     * saved-bodies file so the pair read can name the move off SAVED BODIES.
     *
     * THE STRING BELOW IS THIS WRITING'S PREDICTION, taken from what SCRATCH E of the C2 scratch probe printed for this
     * sentence under this advice (C:/msys64/tmp/p5_f658b_scratch_run2.txt). If the run prints something else, this string
     * is RE-POINTED to what the run printed and the difference is named, not smoothed (G40).
     *
     * HOW THE PRINCIPAL IS BUILT IS ITSELF A RE-POINT, and it came from a red run (G36 / G50). The first take wrote
     * `new TestingAuthenticationToken(principal, credentials)` - TWO arguments - and the run answered 62 tests with TWO
     * errors, both carrying the OTHER sentence: `UnauthorizedException: User is not authenticated` instead of the
     * "no such auth" one (C:/msys64/tmp/p5_f662c_test_run_c2_take2.txt, kept). javap over spring-security-core 7.1.1
     * answers why (C:/msys64/tmp/p5_f662e_tat711.txt / p5_f662f_aat.txt, each javap exit 0): the TWO-argument
     * `TestingAuthenticationToken` constructor calls `AbstractAuthenticationToken(null)` and NEVER calls
     * `setAuthenticated`, and that base constructor initialises its `authenticated` field with `iconst_0` - false - while
     * every constructor that takes authorities calls `setAuthenticated(true)` itself. So the principal this test handed in
     * was NOT authenticated and the controller answered its `!authentication.isAuthenticated()` half, which is exactly
     * the difference this test claims to witness. The principal below is built with the authorities-taking constructor and
     * an EMPTY authority list, which is the shape that is authenticated without being an OAuth2 token - what a Bearer
     * call actually presents to this handler.
     */
    @Test
    void checkAuthWithABearerStylePrincipalAnswersTheWholeProblemDetailBodyMeasuredInC2() throws Exception {
        Collection<? extends GrantedAuthority> noAuthorities = List.of();
        mvc().perform(get(CHECK_AUTH)
                .principal(new TestingAuthenticationToken("bearer-style-principal", "credentials-not-used",
                        noAuthorities)))
                .andDo((MvcResult r) -> measure("non-oauth2-principal", r))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(CHECK_AUTH))
                .andExpect(jsonPath("$.detail").value("User is not authenticated - no such auth"))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string("{\"detail\":\"User is not authenticated - no such auth\","
                        + "\"instance\":\"/check-auth\",\"status\":401,\"title\":\"Unauthorized\"}"));
    }

    /** THE 200 SUCCESS SHAPE, UNTOUCHED BY C2 AND PINED AS UNTOUCHED (the P1 payload-shape rule rides it). */
    @Test
    void checkAuthWithAnOAuth2PrincipalAnswersTheOkBodyUnchanged() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()))
                .andDo((MvcResult r) -> measure("oauth2-principal-200", r))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string("{\"ok\":\"User is authenticated\"}"));
    }

    /** THE 302 SUCCESS SHAPE, UNTOUCHED BY C2: ?redirect= still bounces, still carries no body. */
    /** RE-POINTED 18 Dec 2026 - ROW 1 OF THE OWNER-ORDERED BACKEND FIXES (`AuthController.redirectLocationFor`).
     *  THE VALUE THIS ROW SENT IS THE ONE THAT MOVES: `http://localhost:5173/after-login` is an absolute URI naming
     *  another host, and the 302 it answered is exactly the shape that fix closes. The 302 SHAPE stays pinned here -
     *  the row below answers it for a SITE-RELATIVE `/after-login`, same status, same empty body - and the row under
     *  it pins what the old value now answers: the 200 body, and no `Location` header at all. Nothing else in this
     *  file moved. */
    @Test
    void checkAuthWithAnOAuth2PrincipalAndASiteRelativeRedirectAnswersThe302Unchanged() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal())
                .param("redirect", "/after-login"))
                .andDo((MvcResult r) -> measure("oauth2-principal-302", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "/after-login"))
                .andExpect(content().string(""));
    }

    /** THE OLD VALUE OF THE ROW ABOVE, kept as a reading of what it answers now instead of what it answered. */
    /** DATED 18 Dec 2026 - FINISH OF ROW 1, ONE SENTENCE ON THIS ROW BEFORE THE NEW ONES: with the allow-list wired,
     *  this refusal is origin-relative, not value-absolute - it holds because THIS harness names 3000, not 5173. The
     *  accepted side of the same rule is pinned in the four rows below, each naming its own list. */
    @Test
    void checkAuthWithAnAbsoluteRedirectIsAnsweredTheOkBodyAndNoLocationHeaderAtAll() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal())
                .param("redirect", "http://localhost:5173/after-login"))
                .andDo((MvcResult r) -> measure("absolute-redirect-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(content().string("{\"ok\":\"User is authenticated\"}"));
    }

    /*
     * ==========================================================================================
     * NEW 18 Dec 2026 - FINISH OF ROW 1 (owner's word "implement all of it"): the absolute half
     * of `AuthController.redirectLocationFor`, an `http`/`https` value accepted when - and only
     * when - its normalized origin (default ports folded) matches a configured allowed origin.
     * These rows exist because the shipped SPA sends absolute values (`stores/session.ts` hands
     * `window.location.href` / `window.location.origin`), and a site-relative-only gate refused
     * the site's OWN post-login bounce. Every row below NAMES its list, so each is a reading of
     * the rule and not of the environment.
     * ==========================================================================================
     */

    /** THE BOUNCE RESTORED: the exact value the SPA sends, ACCEPTED when 5173 is a configured origin. */
    @Test
    void checkAuthWithAnAbsoluteRedirectToAConfiguredOriginAnswersThe302WithThatExactLocation() throws Exception {
        mvcWithAllowedOrigins(List.of("http://localhost:5173"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "http://localhost:5173/after-login"))
                .andDo((MvcResult r) -> measure("configured-absolute-accepted", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "http://localhost:5173/after-login"))
                .andExpect(content().string(""));
    }

    /** THE OTHER SIDE OF THE SAME ROW: an absolute value whose origin NO named entry lists still answers the 200. */
    @Test
    void checkAuthWithAnAbsoluteRedirectToAnUnconfiguredOriginAnswersTheOkBodyAndNoLocationHeader() throws Exception {
        mvcWithAllowedOrigins(List.of("http://localhost:5173"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "http://evil.example"))
                .andDo((MvcResult r) -> measure("unconfigured-absolute-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(content().string("{\"ok\":\"User is authenticated\"}"));
    }

    /** MATCHING HOST, DIFFERENT SCHEME: `https` is not the configured `http` - the normalized origin differs, refused. */
    @Test
    void checkAuthWithAnAbsoluteRedirectToAConfiguredHostUnderAnotherSchemeAnswersTheOkBodyAndNoLocationHeader() throws Exception {
        mvcWithAllowedOrigins(List.of("http://localhost:5173"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "https://localhost:5173/after-login"))
                .andDo((MvcResult r) -> measure("scheme-mismatch-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(content().string("{\"ok\":\"User is authenticated\"}"));
    }

    /** DEFAULT-PORT SPELLINGS ARE ONE ORIGIN, both directions: `:80` written, `:80` left out, same match. */
    @Test
    void checkAuthWithAnAbsoluteRedirectWrittenWithTheDefaultPortSpellingOfAConfiguredOriginIsAccepted() throws Exception {
        mvcWithAllowedOrigins(List.of("http://localhost:80"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "http://localhost/after-login"))
                .andDo((MvcResult r) -> measure("default-port-accepted", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "http://localhost/after-login"))
                .andExpect(content().string(""));

        mvcWithAllowedOrigins(List.of("http://localhost"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "http://localhost:80/after-login"))
                .andDo((MvcResult r) -> measure("default-port-spelled-accepted", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "http://localhost:80/after-login"))
                .andExpect(content().string(""));
    }

    /** A SITE-RELATIVE PATH IS UNMOVED BY THE NEW BRANCH, even when an absolute origin IS configured. */
    @Test
    void checkAuthWithASiteRelativeRedirectStillAnswersThe302WhenAnAbsoluteOriginIsConfigured() throws Exception {
        mvcWithAllowedOrigins(List.of("http://localhost:5173"))
                .perform(get(CHECK_AUTH).principal(oauth2Principal())
                        .param("redirect", "/after-login"))
                .andDo((MvcResult r) -> measure("site-relative-still-302", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "/after-login"))
                .andExpect(content().string(""));
    }

    private static OAuth2AuthenticationToken oauth2Principal() {
        DefaultOAuth2User user = new DefaultOAuth2User(List.of(), Map.of("sub", "test"), "sub");
        return new OAuth2AuthenticationToken(user, List.of(), "notenode");
    }

    /*
     * ==========================================================================================
     * GET /auth/user - the identity half, built 2026-10-25 on the user's word (docs/P5-PLAN.md
     * section 0 names the piece; the address was chosen as option "1", a NEW address, so that no
     * saved reading moves).
     *
     * SAME HARNESS, SAME LIMITS (G46). standaloneSetup over the real AuthController with
     * ApiProblemAdvice installed through setControllerAdvice; NO filter chain runs here, so the gate itself -
     * 401 for an anonymous caller, 403 for a signed-in caller without the role - is NOT evidenced in this room and is
     * NOT claimed here. What is in the room is the MVC layer: which principal fills the parameter, which claims this
     * class reads off it, and what it answers when a claim is not there. The live proof of the security half of THIS
     * address is a direct reading taken off the running stack on 2026-10-25 (200 and 84 bytes with the harness identity
     * of the shape and smoke scripts, 401 with an empty body with no token); the shape pair and the smoke pair re-taken
     * in the same session prove that nothing ELSE moved, and they do not contain this address - adding a line to either
     * probe list changes the harness, and pairs are only comparable with the same harness.
     *
     * THE PRINTS follow the same rule as the /check-auth tests above: status, content type, byte count and the raw body
     * printed off the response object BEFORE any assertion, so a failing pin cannot lose the measurement.
     * ==========================================================================================
     */

    private static final String AUTH_USER = "/auth/user";

    private static void measureIdentity(String label, MvcResult r) throws java.io.UnsupportedEncodingException {
        System.out.println("MEASURED_AUTHUSER " + label
                + " | status=" + r.getResponse().getStatus()
                + " | contentType=" + r.getResponse().getContentType()
                + " | bytes=" + r.getResponse().getContentAsByteArray().length
                + " | body=" + r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private static final Instant NOW = Instant.parse("2026-10-25T18:00:00.00Z");
    private static final Instant LATER = Instant.parse("2026-10-25T18:05:00.00Z");

    /** An OidcUser built the way the login path builds one: an ID token, and optionally the userinfo the login fetched. */
    private static DefaultOidcUser oidcUser(Map<String, Object> idTokenClaims, Map<String, Object> userInfoClaims) {
        OidcIdToken idToken = new OidcIdToken("id-token-value-not-parsed-here", NOW, LATER, idTokenClaims);
        if (userInfoClaims == null) {
            return new DefaultOidcUser(List.of(), idToken);
        }
        return new DefaultOidcUser(List.of(), idToken, new OidcUserInfo(userInfoClaims));
    }

    private static OAuth2AuthenticationToken oidcPrincipal(Map<String, Object> idTokenClaims, Map<String, Object> userInfoClaims) {
        return new OAuth2AuthenticationToken(oidcUser(idTokenClaims, userInfoClaims), List.of(), "keycloak");
    }

    /**
     * THE BROWSER-LOGIN HALF, read off an OidcUser that carries the four claim names this class looks for. THE CLAIM
     * NAMES ARE NOT INVENTED: preferred_username, given_name, family_name and email are the OIDC profile claims this
     * provider writes; which of them THIS realm fills for a human account is written in UserIdentityResponse, together
     * with the one identity this work could measure without the Keycloak admin credentials.
     */
    @Test
    void authUserWithAnOidcSessionPrincipalAnswersTheFourFieldsTheLoginCarried() throws Exception {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "3f2a-identifier-of-the-account");
        claims.put("preferred_username", "notenodedemo");
        claims.put("given_name", "Demo");
        claims.put("family_name", "NoteNode");
        claims.put("email", "demo@example.invalid");
        claims.put("realm_access", Map.of("roles", List.of("default-roles-notenode")));

        mvc().perform(get(AUTH_USER).principal(oidcPrincipal(claims, null)))
                .andDo((MvcResult r) -> measureIdentity("oidc-id-token-claims", r))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.login").value("notenodedemo"))
                .andExpect(jsonPath("$.firstname").value("Demo"))
                .andExpect(jsonPath("$.lastname").value("NoteNode"))
                .andExpect(jsonPath("$.email").value("demo@example.invalid"));
    }

    /**
     * THE SECOND SOURCE, and the one the shipped login half builds: RoleCarryingOidcUserService carries a userinfo
     * when the login fetched one, and this class reads the ID token first and the userinfo second, so a profile claim
     * Keycloak writes into userinfo wins over the same claim in the token. Pinned because the order is a decision and
     * not an accident.
     */
    @Test
    void authUserReadsTheUserinfoClaimsOverTheIdTokenClaimsAndKeepsWhatOnlyTheTokenCarries() throws Exception {
        Map<String, Object> idTokenClaims = new LinkedHashMap<>();
        idTokenClaims.put("sub", "3f2a-identifier");
        idTokenClaims.put("preferred_username", "from-the-token");
        idTokenClaims.put("family_name", "TokenSurname");

        Map<String, Object> userInfoClaims = new LinkedHashMap<>();
        userInfoClaims.put("preferred_username", "from-the-userinfo");
        userInfoClaims.put("given_name", "UserinfoName");
        userInfoClaims.put("email", "userinfo@example.invalid");

        mvc().perform(get(AUTH_USER).principal(oidcPrincipal(idTokenClaims, userInfoClaims)))
                .andDo((MvcResult r) -> measureIdentity("oidc-id-token-then-userinfo", r))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value("from-the-userinfo"))
                .andExpect(jsonPath("$.firstname").value("UserinfoName"))
                .andExpect(jsonPath("$.lastname").value("TokenSurname"))
                .andExpect(jsonPath("$.email").value("userinfo@example.invalid"));
    }

    /**
     * THE BEARER HALF, which is the half the shape and smoke harness arrives through. Built on the JWT claims the same
     * way the resource-server path fills them, and measured against what this realm really hands the machine identity
     * the scripts use: preferred_username and sub present, no given_name, no family_name, no email.
     */
    @Test
    void authUserWithABearerJwtPrincipalAnswersTheUsernameItCarriesAndEmptyStringsForWhatItDoesNot() throws Exception {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "6b1c-identifier-of-the-service-account");
        claims.put("preferred_username", "service-account-notenode_backend");
        claims.put("email_verified", Boolean.TRUE);
        claims.put("realm_access", Map.of("roles", List.of("default-roles-notenode")));
        // MEASURED signature, read with javap -p -c -l over spring-security-oauth2-jose-7.1.1.jar (constructor
        // LocalVariableTable, Jwt.java lines 74-79):
        //   Jwt(String tokenValue, Instant issuedAt, Instant expiresAt, Map headers, Map claims)
        // FIVE arguments, and in this order: the HEADERS map comes BEFORE the claims map, not after it. The constructor
        // also refuses either map empty (Assert.notEmpty, "headers cannot be empty" on line 75,
        // "claims cannot be empty" on line 76), so a real-looking header set is not optional here.
        // This writing first passed six arguments (encoded header and encoded payload named apart), which is why the
        // first test-compile of this piece failed; then, having fixed the count but not the order, the first test run
        // failed on "claims cannot be empty" because the empty header map had landed in the claims slot.
        Map<String, Object> headers = new LinkedHashMap<>();
        headers.put("alg", "RS256");
        headers.put("kid", "test-key-id");
        headers.put("typ", "JWT");
        Jwt jwt = new Jwt("encoded-token-value-not-parsed-here", NOW, LATER, headers, claims);

        mvc().perform(get(AUTH_USER)
                .principal(new JwtAuthenticationToken(jwt, List.of())))
                .andDo((MvcResult r) -> measureIdentity("bearer-jwt-claims", r))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value("service-account-notenode_backend"))
                .andExpect(jsonPath("$.firstname").value(""))
                .andExpect(jsonPath("$.lastname").value(""))
                .andExpect(jsonPath("$.email").value(""));
    }

    /**
     * AN AUTHENTICATED CALLER WHOSE PRINCIPAL CARRIES NO READABLE CLAIMS: four empty strings, and 200, not a refusal.
     * A caller is who the gate let through; a missing claim is not a failure of the caller. The principal below is the
     * DefaultOAuth2User shape this class's own /check-auth test already uses - neither an OidcUser nor a Jwt - which is
     * what an OIDC login whose claims this class cannot read would look like.
     */
    @Test
    void authUserWithAPrincipalThatCarriesNoReadableClaimsAnswersFourEmptyStringsAndNoRefusal() throws Exception {
        mvc().perform(get(AUTH_USER).principal(oauth2Principal()))
                .andDo((MvcResult r) -> measureIdentity("claims-this-class-cannot-read", r))
                .andExpect(status().isOk())
                .andExpect(content().string("{\"login\":\"\",\"email\":\"\",\"firstname\":\"\",\"lastname\":\"\"}"));
    }

    /**
     * THE UNAUTHENTICATED HALF OF THIS ADDRESS, pinned for the shape it answers in - and named as NOT the live proof.
     * On the running stack an anonymous caller never reaches this method: SecurityConfig asks for an authenticated
     * caller holding the role on every address except /login/**, and ExceptionTranslationFilter sends an anonymous
     * refusal to the authentication entry point, which is why every anonymous request keeps answering 401 exactly as
     * the saved smoke pair records. WHAT IS PINED HERE IS THE MVC LAYER ONLY: if an unauthenticated principal ever
     * reached this handler, it would be refused in the one shared error shape, carrying the sentence this class already
     * writes for that case.
     */
    @Test
    void authUserWithNoPrincipalAtAllIsRefusedInTheSharedErrorShape() throws Exception {
        mvc().perform(get(AUTH_USER))
                .andDo((MvcResult r) -> measureIdentity("null-principal", r))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(AUTH_USER))
                .andExpect(jsonPath("$.detail").value("User is not authenticated"))
                .andExpect(jsonPath("$.type").doesNotExist());
    }

    /**
     * THE MAPPING, read on its own without a request: claim present, claim absent, claim that is not a string, and the
     * sub fallback. These three assertions are why a missing claim can never become a made-up name.
     */
    @Test
    void theMappingTakesOnlyWhatTheClaimsNameAndFallsBackToSubForTheLogin() {

        Map<String, Object> complete = new LinkedHashMap<>();
        complete.put("preferred_username", "notenodedemo");
        complete.put("sub", "3f2a-identifier");
        complete.put("email", "demo@example.invalid");
        complete.put("given_name", "Demo");
        complete.put("family_name", "NoteNode");
        UserIdentityResponse filled = AuthController.identityFrom(complete);
        org.junit.jupiter.api.Assertions.assertEquals("notenodedemo", filled.login());
        org.junit.jupiter.api.Assertions.assertEquals("demo@example.invalid", filled.email());
        org.junit.jupiter.api.Assertions.assertEquals("Demo", filled.firstname());
        org.junit.jupiter.api.Assertions.assertEquals("NoteNode", filled.lastname());

        Map<String, Object> nameless = new LinkedHashMap<>();
        nameless.put("sub", "3f2a-identifier");
        nameless.put("email_verified", Boolean.TRUE);
        nameless.put("given_name", null);
        UserIdentityResponse fallback = AuthController.identityFrom(nameless);
        org.junit.jupiter.api.Assertions.assertEquals("3f2a-identifier", fallback.login());
        org.junit.jupiter.api.Assertions.assertEquals("", fallback.email());
        org.junit.jupiter.api.Assertions.assertEquals("", fallback.firstname());
        org.junit.jupiter.api.Assertions.assertEquals("", fallback.lastname());

        UserIdentityResponse nothing = AuthController.identityFrom(Map.of());
        org.junit.jupiter.api.Assertions.assertEquals("", nothing.login());
        org.junit.jupiter.api.Assertions.assertEquals("", nothing.email());
        org.junit.jupiter.api.Assertions.assertEquals("", nothing.firstname());
        org.junit.jupiter.api.Assertions.assertEquals("", nothing.lastname());
    }
}

package com.notenode.backend.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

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

    private MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new AuthController())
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
    @Test
    void checkAuthWithAnOAuth2PrincipalAndARedirectAnswersThe302Unchanged() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal())
                .param("redirect", "http://localhost:5173/after-login"))
                .andDo((MvcResult r) -> measure("oauth2-principal-302", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "http://localhost:5173/after-login"))
                .andExpect(content().string(""));
    }

    private static OAuth2AuthenticationToken oauth2Principal() {
        DefaultOAuth2User user = new DefaultOAuth2User(List.of(), Map.of("sub", "test"), "sub");
        return new OAuth2AuthenticationToken(user, List.of(), "notenode");
    }
}

package com.notenode.backend.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group G's second slice - the three branch halves of `controller/AuthController` the number says no test
 * of this repository ever took.
 *
 * THE HALVES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`, each `1 of 4` or `1 of 2`:
 *  - **56**  `if (authentication == null || !authentication.isAuthenticated())` - the `authentication == null` half is
 *    already pinned committed (`AuthControllerTest` line 110, no principal at all), and the BEARER half is pinned at
 *    its line 147 with a principal built through the authorities-taking constructor, which IS authenticated. The missing
 *    half is a principal that ARRIVES AND IS NOT AUTHENTICATED.
 *  - **63**  `if (redirect != null && !redirect.isEmpty())` - the committed rows ask "no redirect at all" (line 167)
 *    and "a redirect" (line 178). Neither asks `?redirect=`, which is the third thing a browser really sends.
 *  - **149** the same two-term test on `GET /auth/user`, whose missing half is the same one: a principal that arrives
 *    and is not authenticated.
 *
 * WHY A PRINCIPAL CAN ARRIVE UNAUTHENTICATED, said because it looks like a test artefact and is not: Spring's own
 * `Authentication` argument is filled from the request's user, and a filter chain can hand over a token that reports
 * itself unauthenticated (a session restored after the account was disabled, a token cleared by `SecurityContext`
 * manipulation, or an `AbstractAuthenticationToken` built without the authorities-taking constructor). The committed
 * file already recorded the constructor half of this fact at its lines 133-144, on a red run, and this file rides the
 * other side of the same measurement: the two-argument `TestingAuthenticationToken` is NOT authenticated, which is
 * exactly the shape line 56 and line 149 are about.
 *
 * SAME HARNESS, SAME LIMITS as `AuthControllerTest` (its header, lines 40-52): `standaloneSetup` over the REAL
 * `AuthController` with `ApiProblemAdvice` installed through `setControllerAdvice`; NO filter chain runs here, so the
 * gate itself - 401 anonymous, 403 without the role - is not evidenced in this room and is not claimed here. What is in
 * the room is which answer the handler gives when the credentials arrive without being authenticated.
 */
class TheTwoAuthAddressesThatNeverOnceMetAnUnauthenticatedPrincipalAndTheRedirectThatNeverOnceArrivedEmptyTest {

    private static final String CHECK_AUTH = "/check-auth";
    private static final String AUTH_USER = "/auth/user";

    /* DATED 18 Dec 2026 - the construction line below moved (finish of row 1, see the dated block on
     * `AuthController`'s new constructor): `AuthController` now takes the allowed-origin list. This harness names
     * the production default `http://localhost:5173`; 0 row of this file changes meaning - the only redirect values
     * it asks are absent and empty, which no list can change. */
    private static MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new AuthController(List.of("http://localhost:5173")))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /** A principal that IS on the request and is NOT authenticated - the two-argument constructor's own shape. */
    private static TestingAuthenticationToken arrivedButNotAuthenticated() {
        return new TestingAuthenticationToken("someone-who-arrived", "credentials-not-used");
    }

    private static OAuth2AuthenticationToken oauth2Principal() {
        DefaultOAuth2User user = new DefaultOAuth2User(List.of(), Map.of("sub", "test-subject"), "sub");
        return new OAuth2AuthenticationToken(user, List.of(), "notenode");
    }

    /**
     * LINE 56, THE MISSING HALF. The principal is present - so the first term of the `||` answers false - and
     * `isAuthenticated()` answers false, so the refusal is this address's own sentence and not the bearer branch's
     * "no such auth" one. The two sentences differing is the whole point of the row: the address tells a caller which
     * of the two facts it found.
     */
    @Test
    void checkAuthWithAPrincipalThatArrivedUnauthenticatedIsRefusedWithTheNotAuthenticatedSentence() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(arrivedButNotAuthenticated()))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value("User is not authenticated"));
    }

    /**
     * LINE 149, THE SAME MISSING HALF ON THE IDENTITY ADDRESS. Same principal, same refusal, same sentence - the two
     * addresses of this class refuse an unauthenticated arrival in the same words, which is what the header of this
     * file claims and what the number said had never been run for either of them.
     */
    @Test
    void authUserWithAPrincipalThatArrivedUnauthenticatedIsRefusedInTheSameWords() throws Exception {
        mvc().perform(get(AUTH_USER).principal(arrivedButNotAuthenticated()))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value("User is not authenticated"));
    }

    /**
     * LINE 63, THE EMPTY-`redirect` HALF. `?redirect=` with nothing after the `=`: the first term is true (a value
     * arrived) and the second is false (it is empty), so this address does NOT build a Location header for an empty
     * URI and answers its 200 body instead - the same body and the same bytes as a request that named no redirect at
     * all, which is the P1 payload-shape rule the committed row at `AuthControllerTest` line 167 pins character for
     * character.
     */
    @Test
    void checkAuthWithAnEmptyRedirectIsAnsweredTheOkBodyAndNotARedirectToNowhere() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", ""))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string("{\"ok\":\"User is authenticated\"}"));
    }
}

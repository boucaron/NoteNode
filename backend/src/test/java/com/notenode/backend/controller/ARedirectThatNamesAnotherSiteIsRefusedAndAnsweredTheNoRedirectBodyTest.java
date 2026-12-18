package com.notenode.backend.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.web.ApiProblemAdvice;

/*
 * NEW 18 Dec 2026 - ROW 1 OF THE OWNER-ORDERED BACKEND FIXES: THE `?redirect=` VALUE OF `GET /check-auth` IS NOW A
 * SITE-RELATIVE PATH OR NOTHING. The open-redirect reading is written on `AuthController.redirectLocationFor`; this
 * file is the proof, one value per row, in the open.
 *
 * WHAT EACH ROW ASKS AND WHY THAT VALUE. The shipped code handed the value straight to `URI.create`, so the question a
 * caller asked was "which site do you want this session bounced to". The four refused values are the four spellings
 * that question had:
 *  - `//evil.example`  - protocol-relative. It starts with the `/` this address requires and its SECOND character is a
 *    `/`, which is what tells a browser "same scheme, that host"; a gate that only looked at character 0 waves it through.
 *  - `\evil.example`   - a backslash-led value, which several browsers resolve the way they resolve `//`.
 *  - `http://evil.example` - the plain absolute form, and the one an existing row in `AuthControllerTest` used to pin
 *    as a success shape (that row is re-pointed in that file, in a dated block).
 *  - `/\evil.example`  - rooted here and then leaving: the second character is a backslash.
 * The two accepted values are `/after-login` and the bare `/`, the last one because a one-character value has no
 * second character to test and a redirect to the site root is a legitimate value, not an edge to refuse. The last row
 * is the one that keeps this address honest about its own answers: a value `URI` cannot parse (`/a b` - a space, which
 * `URI.create` refuses) answers the SAME 200 as an absent parameter rather than an exception, so closing the redirect
 * does not open a 500 in its place.
 *
 * THE DEFAULT, AND WHY IT IS NOT INVENTED. Every refused row asserts the 200 body `{"ok":"User is authenticated"}`
 * with NO `Location` header, which is what this address already answered when the parameter was absent - the rows
 * committed in `AuthControllerTest` (no parameter) and in
 * `TheTwoAuthAddressesThatNeverOnceMetAnUnauthenticatedPrincipalAndTheRedirectThatNeverOnceArrivedEmptyTest`
 * (`?redirect=` empty). The refusal is therefore the absence, not a new answer.
 *
 * SAME HARNESS, SAME LIMITS as `AuthControllerTest` (its header): `standaloneSetup` over the REAL `AuthController`
 * with `ApiProblemAdvice` installed through `setControllerAdvice`. NO filter chain runs in this room, so the gate
 * itself is not evidenced here and is not claimed; and the OIDC round trip that fills `?redirect=` on a real browser
 * login is a live-stack reading, not a MockMvc one. What is in the room is which answer the handler builds for which
 * value, and whether a `Location` header exists at all. The prints follow the same rule as the committed file: status,
 * content type, byte count and the raw body.
 */
class ARedirectThatNamesAnotherSiteIsRefusedAndAnsweredTheNoRedirectBodyTest {

    private static final String CHECK_AUTH = "/check-auth";
    private static final String OK_BODY = "{\"ok\":\"User is authenticated\"}";

    /* DATED 18 Dec 2026 - the construction line below moved (finish of row 1, see the dated block on
     * `AuthController`'s new constructor): `AuthController` now takes the allowed-origin list. This harness names
     * the production default `http://localhost:5173`; 0 row of this file changes meaning - every refused value here
     * names `evil.example`, an origin no list configures, and every accepted value is site-relative. */
    private static MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new AuthController(List.of("http://localhost:5173")))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    private static OAuth2AuthenticationToken oauth2Principal() {
        DefaultOAuth2User user = new DefaultOAuth2User(List.of(), Map.of("sub", "test"), "sub");
        return new OAuth2AuthenticationToken(user, List.of(), "notenode");
    }

    private static void measure(String label, MvcResult r) throws java.io.UnsupportedEncodingException {
        System.out.println("MEASURED_CHECKAUTH_REDIRECT " + label
                + " | status=" + r.getResponse().getStatus()
                + " | location=" + r.getResponse().getHeader("Location")
                + " | bytes=" + r.getResponse().getContentAsByteArray().length
                + " | body=" + r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** THE ACCEPTED SHAPE, kept in the open beside the refusals: a site-relative path still bounces. */
    @Test
    void aSiteRelativeRedirectIsAnsweredThe302WithThatPathAsTheLocationAndNoBody() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "/after-login"))
                .andDo((MvcResult r) -> measure("site-relative-accepted", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "/after-login"))
                .andExpect(content().string(""));
    }

    /** A bare `/` has no second character to judge and is still a path on this site. */
    @Test
    void aRedirectOfASingleSlashIsAcceptedAsTheSiteRoot() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "/"))
                .andDo((MvcResult r) -> measure("single-slash-accepted", r))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "/"))
                .andExpect(content().string(""));
    }

    /** `//evil.example` - protocol-relative: the second character is the one that refuses it. */
    @Test
    void aProtocolRelativeRedirectIsRefusedToTheNoRedirectBodyWithNoLocationHeader() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "//evil.example"))
                .andDo((MvcResult r) -> measure("protocol-relative-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string(OK_BODY));
    }

    /** `http://evil.example` - the absolute form, which `URI.create` used to accept as it stood. */
    @Test
    void anAbsoluteHttpRedirectIsRefusedToTheNoRedirectBodyWithNoLocationHeader() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "http://evil.example"))
                .andDo((MvcResult r) -> measure("absolute-http-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string(OK_BODY));
    }

    /** `\evil.example` - never rooted here, so the first character refuses it. */
    @Test
    void aBackslashLedRedirectIsRefusedToTheNoRedirectBodyWithNoLocationHeader() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "\\evil.example"))
                .andDo((MvcResult r) -> measure("backslash-led-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string(OK_BODY));
    }

    /** `/\evil.example` - rooted here, then leaves: the second character is a backslash. */
    @Test
    void aSlashThenBackslashRedirectIsRefusedToTheNoRedirectBodyWithNoLocationHeader() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "/\\evil.example"))
                .andDo((MvcResult r) -> measure("slash-then-backslash-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(jsonPath("$.ok").value("User is authenticated"))
                .andExpect(content().string(OK_BODY));
    }

    /** THE ABSENT PARAMETER, re-taken in this room rather than inherited: the answer is the 200 body, byte for byte. */
    @Test
    void aRequestNamingNoRedirectIsAnsweredTheOkBodyExactlyAsItWasAnsweredBeforeThisFix() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()))
                .andDo((MvcResult r) -> measure("no-redirect-parameter", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(content().string(OK_BODY));
    }

    /** A value `URI` cannot parse is refused to the same 200 body - the gate never lets it reach `URI.create`. */
    @Test
    void aRedirectThatUriCannotEvenParseIsRefusedToTheNoRedirectBodyAndNotToAnError() throws Exception {
        mvc().perform(get(CHECK_AUTH).principal(oauth2Principal()).param("redirect", "/after login"))
                .andDo((MvcResult r) -> measure("unparsable-refused", r))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Location"))
                .andExpect(content().string(OK_BODY));
    }
}

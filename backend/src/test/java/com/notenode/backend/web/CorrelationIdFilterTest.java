package com.notenode.backend.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.util.EnumSet;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.notenode.backend.config.CorrelationIdFilterConfig;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.ServletException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;

/**
 * NEW 2026-11-03, P6 row 4 (observability), ASK 23 answered "A". Six pins around the correlation filter, in the room
 * style this repo already uses: nothing here boots a context, no database is touched, no filter chain of the running
 * stack is involved, and every claim that comes from the shipped framework is read off the shipped jar first.
 *
 * WHAT THIS ROOM CAN SHOW. The filter called directly, with a mock request, a mock response and a mock chain - the
 * same shape NotAuthorizedAccessDeniedHandlerTest uses for the refusal body. What it CANNOT show is the order the
 * servlet container really gives the filter on a running Tomcat: that claim rests on the shipped constant read below
 * (Boot's own properties class), and a live reading of it needs a request against a stack that carries this filter -
 * which needs the next start of backend 2724, and a start is the owner's act because it ends the owner's session.
 *
 * ONE THING THIS ROOM FOUND BY RUNNING IT RATHER THAN READING ABOUT IT. Pin 5 split in two because the shipped
 * once-per-dispatch marker is not a once-per-request promise: javap -c over spring-web-7.0.9.jar answers
 * OncePerRequestFilter.doFilter with setAttribute at offset 139, doFilterInternal at 150 and removeAttribute at 156
 * and 169 - the marker exists only while one dispatch is in flight. A nested pass inside that dispatch keeps the id;
 * the next dispatch gets a fresh one. Both halves are pinned, because the first draft of this file asserted the
 * narrower claim and the run answered it with two different ids.
 *
 * WHY SecurityFilterProperties APPEARS HERE AND NOT IN THE PRODUCTION FILE. The production file writes -200 and says
 * why; this file is where "below Boot's own security chain" becomes a pinned comparison against the shipped constant
 * instead of a number quoted from a document. spring-boot-security 4.2.0 is a compile-scope dependency of
 * spring-boot-starter-security (corrected 19 Dec 2026 -- Boot 4.2.0 at backend/pom.xml:32; 4.1.1 was the pin of
 * the day, read off spring-boot-starter-security-4.1.1.pom, and javap over spring-boot-security-4.2.0.jar answers
 * the same -100, recorded in CorrelationIdFilterConfig.java:22-23), so the constant is on this classpath
 * without adding anything.
 */
class CorrelationIdFilterTest {

    private static final String HEADER = CorrelationIdFilter.HEADER_NAME;
    private static final String MDC_KEY = CorrelationIdFilter.MDC_KEY;

    // ---------------------------------------------------------------------------------------------
    // Pin 1: the header is on the answer, and it is a server-made UUID.
    // ---------------------------------------------------------------------------------------------

    @Test
    void everyRequestIsAnsweredWithAServerMadeCorrelationIdHeader() throws Exception {

        MockHttpServletResponse response = run("GET", "/notenodes/active", null);

        System.out.println("MEASURED_header name=" + HEADER + " value=" + response.getHeader(HEADER));

        assertThat(response.getHeader(HEADER)).isNotBlank();
        // Parses as a UUID, so a log reader can quote it and a caller can echo it back without a format to guess.
        assertThat(UUID.fromString(response.getHeader(HEADER))).isNotNull();
    }

    // ---------------------------------------------------------------------------------------------
    // Pin 2: the header exists BEFORE downstream gets the request, because a refusal commits the response.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theHeaderIsStillWrittenWhenDownstreamCommitsTheResponseFirst() throws Exception {

        // A chain that does what NotAuthorizedAccessDeniedHandler does to a refusal: write a body, set a status.
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notenodes/active");
        FilterChain refusalWritingDownstream = (req, res) -> {
            HttpServletResponse refusal = (HttpServletResponse) res;
            refusal.setStatus(403);
            refusal.setContentType("application/problem+json");
            refusal.getWriter().write("{\"detail\":\"Not authorized\"}");
            refusal.flushBuffer();
        };

        new CorrelationIdFilter().doFilter(request, response, refusalWritingDownstream);

        System.out.println("MEASURED_committed committed=" + response.isCommitted()
                + " status=" + response.getStatus() + " header=" + response.getHeader(HEADER));

        assertThat(response.isCommitted()).isTrue();          // downstream really did finish the response
        assertThat(response.getStatus()).isEqualTo(403);
        assertThat(response.getHeader(HEADER)).isNotBlank();  // and the id is on it anyway
    }

    // ---------------------------------------------------------------------------------------------
    // Pin 3: a caller-supplied value is thrown away, not echoed. Both spellings are read.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aCallerSuppliedCorrelationIdIsNeverEchoedBackOrPublishedToTheLog() throws Exception {

        String garbage = "../../etc/passwd<script>alert(1)</script>";
        String looksValid = UUID.randomUUID().toString();

        MockHttpServletResponse garbageResponse = run("GET", "/notes/inactive", garbage);
        MockHttpServletResponse validResponse = run("GET", "/notes/inactive", looksValid);

        System.out.println("MEASURED_suppressed supplied=" + garbage + " answered=" + garbageResponse.getHeader(HEADER));
        System.out.println("MEASURED_suppliedUuid supplied=" + looksValid + " answered=" + validResponse.getHeader(HEADER));

        assertThat(garbageResponse.getHeader(HEADER)).isNotEqualTo(garbage).isNotBlank();
        // The dangerous case is the well-formed one: a caller could otherwise plant a string that walks into log lines.
        assertThat(validResponse.getHeader(HEADER)).isNotEqualTo(looksValid);

        AtomicReference<String> publishedToTheChain = new AtomicReference<>();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notes/inactive");
        request.addHeader(HEADER, looksValid);
        MockHttpServletResponse response = new MockHttpServletResponse();
        new CorrelationIdFilter().doFilter(request, response, capturingMdc(publishedToTheChain));

        assertThat(publishedToTheChain.get()).isEqualTo(response.getHeader(HEADER)).isNotEqualTo(looksValid);
    }

    // ---------------------------------------------------------------------------------------------
    // Pin 4: the MDC carries the id while the request runs, and carries nothing after it.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theIdTravelsWithTheRequestThroughTheChainAndIsGoneAfterIt() throws Exception {

        AtomicReference<String> insideTheChain = new AtomicReference<>();
        AtomicReference<String> afterTheChain = new AtomicReference<>();

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notesHistory/dba2c8c7-3671-4f2e-89e0-5cadc7988825");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = capturingMdc(insideTheChain);

        new CorrelationIdFilter().doFilter(request, response, chain);
        afterTheChain.set(MDC.get(MDC_KEY));

        System.out.println("MEASURED_mdc header=" + response.getHeader(HEADER)
                + " insideChain=" + insideTheChain.get() + " afterChain=" + afterTheChain.get());

        assertThat(insideTheChain.get()).isNotBlank().isEqualTo(response.getHeader(HEADER));
        // The container reuses its threads: an id left in the map walks into the next caller's log lines.
        assertThat(afterTheChain.get()).isNull();
        assertThat(MDC.get(MDC_KEY)).isNull();
    }

    @Test
    void theMDCIsClearedEvenWhenDownstreamThrows() throws Exception {

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/attachments/upload");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain exploding = (req, res) -> {
            throw new IOException("measured downstream failure");
        };

        assertThatThrownBy(() -> new CorrelationIdFilter().doFilter(request, response, exploding))
                .isInstanceOf(IOException.class)
                .hasMessage("measured downstream failure");

        System.out.println("MEASURED_mdcAfterThrow mdc=" + MDC.get(MDC_KEY) + " header=" + response.getHeader(HEADER));

        assertThat(MDC.get(MDC_KEY)).isNull();
        // The failure answer is whatever the downstream left there - the filter adds no status and no body.
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(response.getHeader(HEADER)).isNotBlank();
    }

    // ---------------------------------------------------------------------------------------------
    // Pin 5: one id per DISPATCH. Two tests, because the shipped guard is narrower than the phrase "once per
    // request" suggests, and the difference was found by running it rather than by reading a document.
    // javap -c over spring-web-7.0.9.jar, OncePerRequestFilter.doFilter: setAttribute at offset 139,
    // doFilterInternal at 150, removeAttribute at 156 AND 169 - the marker lives only inside one dispatch.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aNestedPassOnTheSameRequestIsNotGivenASecondId() throws Exception {

        CorrelationIdFilter filter = new CorrelationIdFilter();
        AtomicReference<String> seenInsideTheNestedPass = new AtomicReference<>();

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/check-auth");
        MockHttpServletResponse response = new MockHttpServletResponse();

        FilterChain thatReEntersTheSameFilter = (req, res) -> {
            HttpServletResponse nestedResponse = (HttpServletResponse) res;
            seenInsideTheNestedPass.set(nestedResponse.getHeader(HEADER));
            filter.doFilter(req, res, new MockFilterChain()); // a forward or an error nesting the same dispatch
        };

        filter.doFilter(request, response, thatReEntersTheSameFilter);

        System.out.println("MEASURED_nested outerId=" + seenInsideTheNestedPass.get()
                + " afterNestedReturn=" + response.getHeader(HEADER));

        assertThat(seenInsideTheNestedPass.get()).isNotBlank();
        assertThat(response.getHeader(HEADER)).isEqualTo(seenInsideTheNestedPass.get());
    }

    @Test
    void twoSeparateDispatchesAreGivenTwoDifferentIdsEvenForTheSameRequestObject() throws Exception {

        String first = run("GET", "/check-auth", null).getHeader(HEADER);
        String second = run("GET", "/check-auth", null).getHeader(HEADER);

        System.out.println("MEASURED_ids dispatchOne=" + first + " dispatchTwo=" + second);

        // The shipped guard is removed in its own finally (javap -c, removeAttribute at offsets 156 and 169), so a
        // later dispatch - a retry, an async re-dispatch, a forwarded error page - really does get its own id. That is
        // the behaviour this project wants from a correlation id: a new dispatch is a new line in the log.
        assertThat(first).isNotBlank().isNotEqualTo(second);
    }

    // ---------------------------------------------------------------------------------------------
    // Pin 6: the registration sits BELOW Boot's own security chain order, read off the shipped constant.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theFilterIsRegisteredBelowBootshownSecurityChainOrderSoItRunsFirst() {

        FilterRegistrationBean<CorrelationIdFilter> registration =
                new CorrelationIdFilterConfig().correlationIdFilterRegistration();

        EnumSet<DispatcherType> dispatchers = registration.determineDispatcherTypes();

        System.out.println("MEASURED_registration order=" + registration.getOrder()
                + " bootSecurityOrder=" + SecurityFilterProperties.DEFAULT_FILTER_ORDER
                + " name=" + registration.getFilterName()
                + " urlPatterns=" + registration.getUrlPatterns()
                + " dispatchers=" + dispatchers);

        // Lower runs first. Boot's chain measures -100 in its own class file; this sits below it so the id and the
        // header are published before a refusal is answered.
        assertThat(SecurityFilterProperties.DEFAULT_FILTER_ORDER).isEqualTo(-100);
        assertThat(registration.getOrder())
                .isEqualTo(CorrelationIdFilterConfig.FILTER_ORDER)
                .isLessThan(SecurityFilterProperties.DEFAULT_FILTER_ORDER);

        assertThat(registration.getFilterName()).isEqualTo("correlationIdFilter");
        assertThat(registration.getUrlPatterns()).containsExactly("/*");
        assertThat(dispatchers).contains(DispatcherType.REQUEST, DispatcherType.ERROR, DispatcherType.ASYNC);
        assertThat(registration.getFilter()).isInstanceOf(CorrelationIdFilter.class);
    }

    // ---------------------------------------------------------------------------------------------
    // Harness
    // ---------------------------------------------------------------------------------------------

    private static MockHttpServletResponse run(String method, String path, String suppliedHeader)
            throws ServletException, IOException {

        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        if (suppliedHeader != null) {
            request.addHeader(HEADER, suppliedHeader);
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        new CorrelationIdFilter().doFilter(request, response, new MockFilterChain());
        return response;
    }

    /** A chain that records the MDC value it can see, which is what a log line inside the request would see. */
    private static FilterChain capturingMdc(AtomicReference<String> seen) {
        return new FilterChain() {
            @Override
            public void doFilter(ServletRequest request, ServletResponse response) {
                seen.set(MDC.get(MDC_KEY));
            }
        };
    }
}

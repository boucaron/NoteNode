package com.notenode.backend.web;

import java.io.IOException;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * NEW 2026-11-03, P6 row 4 (observability), ASK 23 answered "A" -- the correlation-id filter, and ONLY that.
 *
 * WHAT THIS IS. One id per dispatch (a nested pass reuses it, the next dispatch gets a fresh one - both pinned), made
 * by the server, put in three places before anything downstream runs: the
 * {@value #MDC_KEY} slot of the SLF4J MDC (pinned in CorrelationIdFilterTest; the pattern that prints it is
 * application.yaml's logging.pattern.level), the response header {@value #HEADER_NAME} (so the caller can quote the id
 * back), and nothing else. No dependency was fetched for it: 0 correlation hits and 0 MDC hits existed in backend/src
 * before this file, and both facts are recorded in docs/P6-PLAN.md section 14 beside the ruling that asked for it.
 *
 * WHAT ROW 4 DID NOT GET, on the owner's word. The owner's answer to ASK 23 was "A": actuator and JSON log encoding
 * were REFUSED, not deferred. The sentence that rules it is "I don't like the actuator part to be accessible", and it
 * refuses the shape docs/MASTER_PLAN.md:226 planned (permit /actuator/health publicly, everything else authenticated).
 * There is therefore still no spring-boot-starter-actuator in backend/pom.xml (0 hits), no logstash encoder, no
 * /actuator address, and nothing in this file reaches the network. docs/P6-PLAN.md section 14 carries the refusal in a
 * NEW section; the committed MASTER_PLAN line is not rewritten.
 *
 * WHY IT RUNS BEFORE THE SECURITY CHAIN, and how that was measured instead of assumed. This filter writes a response
 * header. Spring Security's own chain writes the 401/403 body of a refusal (NotAuthorizedAccessDeniedHandler, and the
 * entry point for an anonymous caller) and a written body is a committed response, so a filter that ran AFTER that
 * chain could not add the header to a refused request. The chain is registered as a servlet-container filter named
 * "springSecurityFilterChain" with the order read from Boot's own properties class: javap -constants over
 * spring-boot-security-4.1.1.jar answers {@code SecurityFilterProperties.DEFAULT_FILTER_ORDER = -100} (and
 * SecurityFilterAutoConfiguration.securityFilterChainRegistration reads getOrder() from it). Re-read 19 Dec 2026
 * at this stop, 0 word above rewritten: javap over spring-boot-security-4.2.0.jar answers the same -100 unchanged
 * -- recorded in CorrelationIdFilterConfig.java:22-23 -- and Boot 4.2.0 stands at backend/pom.xml:32; the 4.1.1 jar
 * named above is the jar of 2026-11-03. The registration in
 * CorrelationIdFilterConfig therefore sits BELOW -100, at -200, and CorrelationIdFilterTest pins that gap against the
 * shipped constant rather than against a number copied from a document. What is NOT claimed here: a live reading of the
 * order on the running stack. backend 2724 serves the classes it loaded at 2026-11-03 20:41:25, so it does NOT carry
 * this filter until the owner next starts it -- and a restart would end the owner's session, which only the owner can
 * put back. The pin below is a constant read over the shipped jar, which is what this file's claims rest on.
 *
 * WHY THE CLIENT'S OWN VALUE IS THROWN AWAY. A caller may send X-Correlation-Id. It is not read into the id, not
 * echoed back and not written to a log line as text: an accepted caller string would land in log output (and in the
 * header) unvalidated, and this application's ruled scope is personal and intranet use only (docs/P6-PLAN.md ASK 22
 * option 1), which is a scope with no gateway and nobody upstream whose id needs carrying. So the id is always a fresh
 * server-side UUID, and the presence of a caller-supplied header is logged only as a boolean. Corollary, stated rather
 * than left to be discovered: this filter cannot be used to trace a caller, and it is not a nonce, a rate-limit key or
 * a session identifier -- it names ONE request for ONE log reading.
 *
 * WHAT IS DELIBERATELY NOT HERE. No Micrometer, no tracing, no actuator, no JSON layout, no sampling. Nothing in this
 * file reads a request body, a header other than the two named, a database or the network. No status code, no body and
 * no Content-Type is touched: every address of this application answers exactly what it answered before this file
 * existed, which is why no capture pair was taken for it (scripts/shapes.sh records code, bytes, body hash and body key
 * names only -- its curl at line 119 has no header dump -- so a new response header moves none of the 16 saved blocks).
 */
public class CorrelationIdFilter extends OncePerRequestFilter {

    /** The response header this filter writes. Read it from a browser through the dev proxy, not through CORS. */
    public static final String HEADER_NAME = "X-Correlation-Id";

    /** The MDC key the id is published under, and the key application.yaml's log pattern prints. */
    public static final String MDC_KEY = "correlationId";

    private static final Logger LOGGER = LoggerFactory.getLogger(CorrelationIdFilter.class);

    /** A caller may send this header; it is counted, never used. Pinned in CorrelationIdFilterTest. */
    private static final String CLIENT_SUPPLIED_GUARD = CorrelationIdFilter.class.getName() + ".clientSuppliedSuppressed";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        // Always a fresh server-side UUID. request.getHeader(HEADER_NAME) is read once, below, only to say whether a
        // caller sent one -- never as the id.
        String correlationId = UUID.randomUUID().toString();
        boolean callerSuppliedOne = request.getHeader(HEADER_NAME) != null;
        request.setAttribute(CLIENT_SUPPLIED_GUARD, callerSuppliedOne);

        // Published BEFORE the chain runs, so everything the chain logs for this request carries it.
        MDC.put(MDC_KEY, correlationId);
        try {
            // Set before doFilter, not after: downstream is free to commit the response (a refusal writes a body) and a
            // committed response cannot be given a header afterwards.
            response.setHeader(HEADER_NAME, correlationId);

            // debug, not info: at INFO this is one line per request on top of every line the rest of the app already
            // writes. The caller-supplied value is never printed, only whether one arrived.
            LOGGER.debug("correlation id {} for {} {} (callerSuppliedHeader={})",
                    correlationId, request.getMethod(), request.getRequestURI(), callerSuppliedOne);

            filterChain.doFilter(request, response);
        } finally {
            // Cleared on every path, including a downstream throw. The MDC is thread-bound and a servlet container
            // reuses its threads: an id left in the map is an id that walks into the next request's log lines.
            MDC.remove(MDC_KEY);
        }
    }
}

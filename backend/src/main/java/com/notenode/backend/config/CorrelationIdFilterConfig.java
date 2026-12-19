package com.notenode.backend.config;

import java.util.EnumSet;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.notenode.backend.web.CorrelationIdFilter;

import jakarta.servlet.DispatcherType;

/**
 * NEW 2026-11-03, P6 row 4 (observability), ASK 23 answered "A". The one line that makes
 * {@link CorrelationIdFilter} part of the stack, and the one number in this file that carries a measurement.
 *
 * WHY A REGISTRATION BEAN AND NOT A {@code @Component} FILTER. A bean of type Filter is picked up by the container
 * too, but its position is then decided by an annotation this project has not measured against Boot 4.1.1's own
 * registration sorting (4.1.1 is the Boot of 2026-11-03, the date this block carries; Boot is 4.2.0
 * today at {@code backend/pom.xml:32}, and {@code javap -constants} over {@code spring-boot-security-4.2.0.jar},
 * re-read 19 Dec 2026 at this stop, answers {@code SecurityFilterProperties.DEFAULT_FILTER_ORDER = -100} unchanged,
 * so the -200 below still sits 100 places before the security chain). A registration bean states the order in code,
 * where it can be read, and a test can read it
 * back (CorrelationIdFilterTest reads {@code getOrder()}).
 *
 * WHY -200, measured and not guessed. Spring Security's filter chain is itself a container filter, registered as
 * "springSecurityFilterChain" with the order Boot's properties class supplies: javap -constants over
 * spring-boot-security-4.1.1.jar answers {@code SecurityFilterProperties.DEFAULT_FILTER_ORDER = -100}, and javap over
 * {@code SecurityFilterAutoConfiguration} in the same jar answers the method
 * {@code securityFilterChainRegistration(SecurityFilterProperties)} that reads it. Lower runs first, so this filter is
 * put at {@code DEFAULT_FILTER_ORDER - 100 = -200}: it must publish the id and write the response header BEFORE the
 * security chain answers a refusal, because a refusal's body commits the response and a committed response cannot be
 * given a header afterwards. The test pins the gap against the shipped constant instead of against a number copied
 * from a document.
 *
 * WHAT IS NOT CLAIMED HERE. Not a live ordering reading: backend 2724 serves the classes it loaded at 2026-11-03
 * 20:41:25 and does not carry this filter until the owner next starts it, and no restart was taken because a restart
 * ends the owner's session. Dispatcher types are named here (REQUEST, ERROR, ASYNC) instead of left to a default, so
 * the registration says what it covers; what the shipped filter itself does per dispatch is the framework's, and
 * javap over spring-web-7.0.9.jar answers that class with shouldNotFilterAsyncDispatch(), shouldNotFilterErrorDispatch()
 * and doFilterNestedErrorDispatch(...) present. What is pinned in CorrelationIdFilterTest, both halves, is the shipped
 * marker's real reach: a nested pass inside one dispatch keeps the id, and the next dispatch gets a fresh one
 * (OncePerRequestFilter.doFilter removes its own marker - javap -c answers removeAttribute at offsets 156 and 169).
 *
 * WHAT THIS FILE DOES NOT DO. It changes no security rule and no address: SecurityConfig.java is not touched, no
 * request matcher, status code or authority moves. It adds no dependency (row 4's actuator half was REFUSED on the
 * owner's word, "I don't like the actuator part to be accessible", and JSON log encoding with it). It registers one
 * filter, on every URL pattern, and nothing else.
 */
@Configuration
public class CorrelationIdFilterConfig {

    private static final Logger LOGGER = LoggerFactory.getLogger(CorrelationIdFilterConfig.class);

    /** Boot's own security chain sits at -100 (measured over the shipped jar, see the header). This sits below it. */
    public static final int FILTER_ORDER = -200;

    @Bean
    public FilterRegistrationBean<CorrelationIdFilter> correlationIdFilterRegistration() {

        FilterRegistrationBean<CorrelationIdFilter> registration =
                new FilterRegistrationBean<>(new CorrelationIdFilter());

        registration.setName("correlationIdFilter");
        registration.addUrlPatterns("/*");
        registration.setDispatcherTypes(EnumSet.of(DispatcherType.REQUEST, DispatcherType.ERROR, DispatcherType.ASYNC));
        registration.setOrder(FILTER_ORDER);

        LOGGER.info("CorrelationIdFilter registered at order {} (Boot's security chain measures -100)", FILTER_ORDER);
        return registration;
    }
}

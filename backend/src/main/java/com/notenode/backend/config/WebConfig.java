package com.notenode.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import org.springframework.beans.factory.annotation.Value;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

import com.notenode.backend.web.CorrelationIdFilter;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebConfig.class);

    /**
     * Allowed SPA origins, comma separated. Configured through
     * notenode.cors.allowed-origins (see application.yaml / application-dev.yaml).
     */
    @Value("${notenode.cors.allowed-origins:http://localhost:5173}")
    private List<String> allowedOrigins;


    /**
     * THE CORS MAPPING, and the two rulings that sit on it (2026-11-03).
     *
     * THE SHAPE OF THIS CALL STAYS WHERE IT IS. docs/P6-PLAN.md ASK 31 option (a) ruled "move CORS to configuration"
     * NOT NEEDED: the origins are already configuration (notenode.cors.allowed-origins at application.yaml:109, read
     * into the field above, and four origins set in application-dev.yaml:33), so only the mapping call lives in code,
     * and moving that call into a CorsConfigurationSource bean is a shape change that protects nothing. Measured, not
     * assumed: "just use the Boot property" has no door here - grep over META-INF/spring-configuration-metadata.json
     * inside spring-boot-webmvc-4.1.1.jar, spring-boot-webmvc-4.1.2.jar, spring-boot-servlet-4.1.1.jar and
     * spring-boot-servlet-4.1.2.jar answers 0 hits for spring.mvc.cors, and 0 Cors-named classes in those two jars.
     * Re-read 19 Dec 2026 at this stop, 0 word above rewritten: the same grep over
     * META-INF/spring-configuration-metadata.json inside spring-boot-webmvc-4.2.0.jar and
     * spring-boot-servlet-4.2.0.jar answers 0 hits for spring.mvc.cors, and a jar-listing grep of those two jars
     * answers 0 Cors-named entries too; Boot 4.2.0 stands at backend/pom.xml:32. The 4.1.1 / 4.1.2 jars named
     * above are the jars of 2026-11-03.
     *
     * RATE LIMITING IS RULED NOT NEEDED IN THE SAME RULING, and it is written here because this is the file a reader
     * looking for a limit would open. 0 lines of it exist anywhere in backend/src or frontend/notenode-app/src, and no
     * resilience4j or bucket4j is in backend/pom.xml. What caps an upload today is SIZE, not rate: the multipart
     * envelope (1100MB / 1105MB at application.yaml:54-55) over the application cap (1000MB at application.yaml:118).
     * The scope that makes this tolerable is the one the owner ruled at ASK 22 - personal and intranet use only - and
     * the scope's own limit is written in SecurityConfig.java:44-56: a deployment reachable from the public internet
     * owes its own row, and a rate limiter belongs to that row, not to this one.
     */

    /* CORRECTION 18 Dec 2026 - ROW 9 (stale line pointers in the block above; its prose stands as written, the
     * numbers were re-taken whole-line today against application.yaml, 180 lines):
     *  - "application.yaml:109" (notenode.cors.allowed-origins) -> application.yaml:155
     *  - "application.yaml:54-55" (multipart 1100MB / 1105MB) -> application.yaml:74-75
     *  - "application.yaml:118" (1000MB app cap) -> application.yaml:164
     * "application-dev.yaml:33" was re-taken too and still names the four origins - it is NOT stale. */
    @Override
    public void addCorsMappings(CorsRegistry registry) {

        LOGGER.info("WebConfig registering Cors Mapping for origins: {}", allowedOrigins);

        registry.addMapping("/**")
                .allowedOrigins(allowedOrigins.toArray(new String[0]))
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH")
                // P6 ASK 31 option (c2), the owner's word of 2026-11-03 ("a and c2"): EXPOSE the correlation header.
                // allowedHeaders("*") below governs what a caller may SEND; a browser lets scripts READ a response
                // header only if the server names it as exposed. Through the dev proxy the SPA already reads
                // X-Correlation-Id because the call is same origin; through THIS CORS path it could not, so the one
                // response header this project actually wants readable is named here - ONE header, not "*", because an
                // expose-everything list is the shape a later reader cannot audit. Behaviour otherwise unmoved: no
                // origin, method, credential or request header changed, and no address was added.
                .exposedHeaders(CorrelationIdFilter.HEADER_NAME)
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}

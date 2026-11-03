package com.notenode.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import com.notenode.backend.web.CorrelationIdFilter;

/**
 * NEW 2026-11-03, P6 row 3 closing half, ASK 31 answered "a and c2". One pin, and it is the pin the answer actually
 * moves: what the CORS mapping EXPOSES. Everything else about the mapping is asserted here only to show it did not move.
 *
 * WHAT THIS ROOM IS. {@code WebConfig} called directly, into a real {@code CorsRegistry}, with no context, no
 * security chain, no database and no socket - the same shape the other unit rooms in this package use
 * ({@code RoleCarryingOidcUserServiceTest}), plus the {@code ReflectionTestUtils} the controller tests already use to
 * reach a field the framework normally fills.
 *
 * WHY THE READ BELOW IS A REFLECTIVE ONE, measured and not waved at. javap over spring-webmvc-7.0.10.jar answers
 * {@code CorsRegistry} with a public {@code addMapping(String)} and a **protected** {@code getCorsConfigurations()};
 * javap over {@code CorsRegistration} in the same jar answers {@code getCorsConfiguration()} protected too. The mapping
 * this project configures is therefore not readable through the public API of the object it was written into, and no
 * MockMvc route helps either: javap over spring-test-7.0.10.jar answers {@code AbstractMockMvcBuilder} with no CORS
 * helper at all, and a MockMvc preflight in this application would be answered by the security chain (401) before the
 * MVC CORS handling, which is framework behaviour this room cannot reproduce honestly. So the map is read through the
 * shipped accessor with {@code ReflectionTestUtils} (it makes the method accessible), and the claim this file rests on
 * is the CONTENT of the configuration the framework was handed - not a claim about what a browser does with it.
 *
 * WHAT IS NOT CLAIMED HERE. No live preflight reading, no browser reading, and no reading of a real
 * {@code Access-Control-Expose-Headers} answer on the running stack: backend 2724 serves the classes it loaded at
 * 2026-11-03 20:41:25 and carries neither this line nor {@code CorrelationIdFilter} until the owner next starts it.
 * A live CORS reading belongs to the pair owed at a sign-off (docs/P6-PLAN.md ASK 30 parked that live half).
 */
class WebConfigCorsMappingTest {

    private static final String MAPPING_PATH = "/**";

    /** The mapping the shipped {@code CorsRegistry} was handed, read off the shipped protected accessor. */
    private static CorsConfiguration mappingFor(List<String> origins) {

        WebConfig config = new WebConfig();
        // The field @Value fills in a running context; here it is filled by hand, exactly as the controller
        // tests fill a service field. The default in the annotation is application.yaml's own value.
        ReflectionTestUtils.setField(config, "allowedOrigins", origins);

        CorsRegistry registry = new CorsRegistry();
        config.addCorsMappings(registry);

        @SuppressWarnings("unchecked")
        Map<String, CorsConfiguration> mappings =
                (Map<String, CorsConfiguration>) ReflectionTestUtils.invokeMethod(registry, "getCorsConfigurations");

        assertThat(mappings).as("the mapping the shipped CorsRegistry holds").containsKey(MAPPING_PATH);
        return mappings.get(MAPPING_PATH);
    }

    // ---------------------------------------------------------------------------------------------
    // The half ASK 31 changed: the correlation response header is now EXPOSED.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theCorrelationHeaderIsExposedToAScriptOnTheCorsPath() {

        CorsConfiguration mapping = mappingFor(List.of("http://localhost:5173"));

        System.out.println("MEASURED_exposed exposedHeaders=" + mapping.getExposedHeaders()
                + " filterHeader=" + CorrelationIdFilter.HEADER_NAME
                + " allowedOrigins=" + mapping.getAllowedOrigins()
                + " allowCredentials=" + mapping.getAllowCredentials());

        assertThat(mapping.getExposedHeaders()).containsExactly(CorrelationIdFilter.HEADER_NAME);
        // Named from the filter's own constant, so the two files cannot drift apart without this failing.
        assertThat(mapping.getExposedHeaders()).containsExactly("X-Correlation-Id");
    }

    // ---------------------------------------------------------------------------------------------
    // The halves ASK 31 did NOT touch: origins from the property, methods, request headers, credentials.
    // ---------------------------------------------------------------------------------------------

    @Test
    void originsMethodsRequestHeadersAndCredentialsAreUnmoved() {

        List<String> configuredOrigins = List.of(
                "http://localhost:5173", "http://192.168.178.32:5173",
                "http://192.168.178.32:8085", "http://localhost:8085");

        CorsConfiguration mapping = mappingFor(configuredOrigins);

        System.out.println("MEASURED_unmoved origins=" + mapping.getAllowedOrigins()
                + " methods=" + mapping.getAllowedMethods()
                + " allowedHeaders=" + mapping.getAllowedHeaders()
                + " allowCredentials=" + mapping.getAllowCredentials());

        // The four origins application-dev.yaml:33 configures, arriving as configuration rather than as code.
        assertThat(mapping.getAllowedOrigins()).containsExactlyElementsOf(configuredOrigins);
        // Pinned exactly as the shipped setter answered at this run (MEASURED_unmoved above): spring-webmvc 7.0.10
        // hands back the five methods named and does NOT add OPTIONS itself. Asserting the whole list is the point -
        // a future framework that adds a method here should fail this file rather than pass it quietly.
        assertThat(mapping.getAllowedMethods())
                .containsExactlyInAnyOrder("GET", "POST", "PUT", "DELETE", "PATCH");
        assertThat(mapping.getAllowedHeaders()).containsExactly("*");
        assertThat(mapping.getAllowCredentials()).isTrue();

        // The refusal ASK 31 made explicit: allowedHeaders("*") governs what a caller may SEND. It is not, and was
        // never, what a script may READ - which is why the option (c2) line exists above.
        assertThat(mapping.getAllowedHeaders()).doesNotContain("X-Correlation-Id");
        assertThat(mapping.getExposedHeaders()).contains("X-Correlation-Id");
    }
}

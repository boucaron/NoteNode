package com.notenode.backend.web;

import java.io.IOException;
import java.net.URI;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.json.JacksonJsonHttpMessageConverter;
import org.springframework.http.server.ServletServerHttpResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * NEW 2026-10-25 - the filter-chain half of the permission gate: the handler that ANSWERS a caller who is signed in
 * but does not hold the one role this app gates on.
 *
 * WHY THIS CLASS EXISTS AND {@link ApiProblemAdvice} CANNOT DO THIS JOB. The gate is an authorization rule in the
 * filter chain ({@code SecurityConfig}). When it refuses, the refusal is thrown by {@code AuthorizationFilter} as
 * {@code org.springframework.security.authorization.AuthorizationDeniedException} and caught by
 * {@code ExceptionTranslationFilter}, which answers it HERE. Measured over the jar this build resolves
 * (spring-security-web-7.1.1.jar, class {@code ExceptionTranslationFilter}, method {@code handleAccessDeniedException}:
 * {@code AuthenticationTrustResolver.isAnonymous} first - an anonymous caller is sent to the authentication entry
 * point and stays a 401, which is why every anonymous request keeps answering 401 exactly as the saved smoke pair
 * records - and the configured access denied handler only for a caller who IS signed in). None of this reaches the
 * dispatcher, so no {@code @RestControllerAdvice} and no {@code ApiProblemAdvice} is ever asked. The ruled shape
 * (your word of 2026-10-25) is therefore written here: 403, {@code application/problem+json}, {@code detail} carrying
 * "Not authorized", and {@code title}, {@code status} and {@code instance} left to what the framework itself produces
 * for every other refusal of this app.
 *
 * WHERE EACH FIELD COMES FROM - all three of the "left to the framework" fields are framework values, measured, not
 * invented:
 *  <ul>
 *  <li>{@code status} - {@code HttpStatus.FORBIDDEN}, the ruled refusal number.</li>
 *  <li>{@code title} - never set here. {@code ProblemDetail.getTitle()} (javap over spring-web-7.0.9.jar, same class:
 *      when {@code title} is null it resolves {@code HttpStatus.resolve(status).getReasonPhrase()}) answers
 *      "Forbidden" - the same kind of value every other refusal of this app carries ("Bad Request", "Conflict",
 *      "Unauthorized", "Internal Server Error").</li>
 *  <li>{@code instance} - {@code URI.create(request.getRequestURI())}. This is not a choice of mine: it is the rule the
 *      shipped framework itself applies to a {@code ProblemDetail} whose instance is unset (javap over
 *      spring-webmvc-7.0.9.jar, class {@code HttpEntityMethodProcessor.handleReturnValue}: read
 *      {@code ProblemDetail.getInstance()}, and when it is null take
 *      {@code HttpServletRequest.getRequestURI()} and call {@code ProblemDetail.setInstance}). At this level nothing
 *      writes it for us - {@code ResponseEntityExceptionHandler.handleExceptionInternal} (javap over the same jar) ends
 *      in {@code ErrorResponse.updateAndGetBody} and never names an instance; only the MVC write stage does, and the
 *      gate answers before that stage exists. So the framework's own rule is applied, not a made-up path.</li>
 *  </ul>
 *
 * WHY THE BODY IS WRITTEN WITH THE SHIPPED {@code JacksonJsonHttpMessageConverter} AND NOT BY HAND: that converter is
 * the one this app's refusals are already written with, and it registers spring-web's own
 * {@code ProblemDetailJacksonMixin} (javap over spring-web-7.0.9.jar, class
 * {@code org.springframework.http.converter.json.JacksonJsonHttpMessageConverter}, static initializer loads
 * {@code ProblemDetailJacksonMixin}; the mixin is why {@code type} is absent and the four fields are the whole body,
 * exactly as {@code ApiProblemAdvice}'s answers read). A hand-written map would be a second error shape, which is the
 * one thing this phase's error ruling closed.
 *
 * WHAT THE AUTHORITY STRING IS, and the trap it carries. The check this gate is paired with is
 * {@code AuthorityAuthorizationManager.hasAuthority(REQUIRED_AUTHORITY)} - the manager
 * {@code authorizeHttpRequests(...).hasAuthority(...)} builds (measured with javap over
 * spring-security-web-7.1.1.jar, class {@code RequestMatcherDelegatingAuthorizationManager$Builder$AuthorizedUrl},
 * method {@code hasAuthority}: it calls {@code AuthorityAuthorizationManager.hasAuthority} directly). The value the
 * app writes on a caller is {@code ROLE_} plus the Keycloak role name IN CAPITALS - both token paths do it that way
 * ({@code KeycloakGrantedAuthoritiesConverter} for a bearer token, {@code RoleCarryingOidcUserService} for the login
 * session). So the string below is {@code ROLE_DEFAULT-ROLES-NOTENODE}. Written as the spelling Keycloak uses
 * ({@code hasRole("default-roles-notenode")}, which looks for {@code ROLE_default-roles-notenode}) the gate would
 * refuse every caller in the realm, including the ones holding the role. {@code NotAuthorizedAccessDeniedHandlerTest}
 * pins both sides of that.
 */
public final class NotAuthorizedAccessDeniedHandler implements AccessDeniedHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(NotAuthorizedAccessDeniedHandler.class);

    /**
     * The one authority this app gates on: the realm role {@code default-roles-notenode} as THIS app writes it -
     * {@code ROLE_} prefix, name in capitals. One place, read by {@code SecurityConfig} for the rule and here for the
     * log line, so the spelling cannot drift.
     */
    public static final String REQUIRED_AUTHORITY = "ROLE_DEFAULT-ROLES-NOTENODE";

    /** The ruled sentence. Your words of 2026-10-25, kept verbatim in {@code detail}. */
    public static final String NOT_AUTHORIZED_DETAIL = "Not authorized";

    /** The shipped converter, with the shipped ProblemDetail mixin. Built once; it never touches the network. */
    private final JacksonJsonHttpMessageConverter problemWriter = new JacksonJsonHttpMessageConverter();

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException denied)
            throws IOException {

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, NOT_AUTHORIZED_DETAIL);
        problem.setInstance(URI.create(request.getRequestURI()));

        // Named in the log so a live refusal can be read out of logs/backend.log without printing who was refused.
        LOGGER.warn("Permission gate refused {} with 403: the caller does not hold {}",
                request.getRequestURI(), REQUIRED_AUTHORITY);

        ServletServerHttpResponse serverResponse = new ServletServerHttpResponse(response);
        serverResponse.setStatusCode(HttpStatus.FORBIDDEN);
        this.problemWriter.write(problem, MediaType.APPLICATION_PROBLEM_JSON, serverResponse);
    }
}

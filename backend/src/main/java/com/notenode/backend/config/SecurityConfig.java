package com.notenode.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.Customizer;

import com.notenode.backend.web.NotAuthorizedAccessDeniedHandler;

import org.springframework.security.oauth2.client.oidc.web.logout.OidcClientInitiatedLogoutSuccessHandler;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;



import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

     private static final Logger LOGGER = LoggerFactory.getLogger(SecurityConfig.class);

    /** Where Keycloak sends the browser after an OIDC-initiated logout. */
    @Value("${notenode.auth.post-logout-redirect-uri:http://localhost:8085/}")
    private String postLogoutRedirectUri;


    @Bean
    public SecurityFilterChain configure(HttpSecurity http, ClientRegistrationRepository clientRegistrationRepository) throws Exception {

        LOGGER.info("Initializing Security Filter Chain...");

         // Logout Success Handler
         OidcClientInitiatedLogoutSuccessHandler logoutSuccessHandler =
         new OidcClientInitiatedLogoutSuccessHandler(clientRegistrationRepository);
         logoutSuccessHandler.setPostLogoutRedirectUri(postLogoutRedirectUri);

        // Security Filter Chain
        http
        // CSRF
        .csrf(csrf -> csrf.disable()) // CSRF IS OFF, AND - THIS APPLICATION IS NOT STATELESS. A signed-in caller rides a
            // JSESSIONID session cookie (server.servlet.session.cookie: http-only true, same-site Lax, secure from
            // NOTENODE_COOKIE_SECURE, default false because this stack has no TLS) and the SPA sends withCredentials
            // (frontend/notenode-app/src/api/client.ts:34-35, baseURL '/api'). The sentence this line used to carry -
            // "Disable CSRF for stateless REST APIs" - described the wrong flow and was corrected on the owner's word
            // of 2026-11-03 ("it is not stateless at all"). THE RULING WAS MADE THE SAME DAY (docs/P6-PLAN.md ASK 22,
            // option 1): CSRF STAYS OFF, DELIBERATELY, BECAUSE THE DEPLOYMENT SCOPE IS RULED AS PERSONAL AND INTRANET
            // USE ONLY - localhost or a private network, no TLS, one allowed browser origin (notenode.cors.allowed-origins,
            // default http://localhost:5173) with credentials, and every write already judged by ownership before it is
            // answered. WHAT THAT SCOPE DOES NOT LICENCE: taking this application somewhere reachable from the internet.
            // A public deployment owes its own row - TLS plus a Secure cookie, CSRF re-evaluated, rate limiting on
            // /attachments/upload, and the docs/SECRETS.md section 2 rotations closed first - and none of it is done here.
        // Session Management
        .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
        // Authorization Rules - THE PERMISSION GATE, built 2026-10-25 (your word, docs/P5-PLAN.md item 19:
        // "A caller whose token does not carry the realm role default-roles-notenode is refused on every address
        // except /login/**, answered 403").
        //
        // hasAuthority, NOT hasRole. The authority this app writes on a caller is ROLE_ plus the Keycloak role name IN
        // CAPITALS (KeycloakGrantedAuthoritiesConverter for a bearer token, RoleCarryingOidcUserService for a login
        // session - RoleCarryingOidcUserServiceTest pins that capitalisation). hasRole("default-roles-notenode") looks
        // for ROLE_default-roles-notenode and would match nothing at all.
        //
        // Anonymous stays anonymous. This line changes WHO IS REFUSED AMONG SIGNED-IN CALLERS only: an anonymous
        // caller is still refused by this same rule, but ExceptionTranslationFilter sends an anonymous refusal to the
        // authentication entry point, not to the access denied handler below (measured with javap over
        // spring-security-web-7.1.1.jar: handleAccessDeniedException asks isAnonymous first). Every anonymous request
        // therefore keeps answering 401 exactly as the saved smoke pair records.
        .authorizeHttpRequests(auth -> auth
            // '/unauthenticated' was permitAll() but no such endpoint exists - removed in P1
            // (docs/MASTER_PLAN.md 5.3). Everything below /login/** stays public for the OIDC flow.
            .requestMatchers("/login/**").permitAll()
            .anyRequest().hasAuthority(NotAuthorizedAccessDeniedHandler.REQUIRED_AUTHORITY)
        )
        // The answer a signed-in-but-not-allowed caller gets. Written in the filter chain because a refusal here never
        // reaches ApiProblemAdvice - see that handler's own header for the measurements behind every field.
        .exceptionHandling(ex -> ex.accessDeniedHandler(new NotAuthorizedAccessDeniedHandler()))
        // OAuth2 Login
        // 2026-10-25: the shipped default is replaced by RoleCarryingOidcUserService, which adds the Keycloak role
        // names written in the ID token to the authorities the framework already grants (it already grants only the
        // constant OIDC_USER - measured with javap over spring-security-oauth2-core-7.1.1.jar). This adds roles; it
        // refuses nothing. See that class for the measurements. The hook is measured too: this version carries no
        // oidcUserService on the login configurer itself (javap over spring-security-config-7.1.1.jar, class
        // OAuth2LoginConfigurer, answers no such method and fails the first take), it carries userInfoEndpoint, and
        // UserInfoEndpointConfig is where oidcUserService lives.
        .oauth2Login(oauth2 -> oauth2.userInfoEndpoint(userInfo -> userInfo.oidcUserService(new RoleCarryingOidcUserService())))
        // OAuth2 Resource Server
        // .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))                      
        .oauth2ResourceServer(oauth2 -> oauth2
           .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
        // Logout Configuration
        .logout(logout -> logout
            .logoutSuccessHandler(logoutSuccessHandler)
        );

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakGrantedAuthoritiesConverter());
        return converter;
    }
}

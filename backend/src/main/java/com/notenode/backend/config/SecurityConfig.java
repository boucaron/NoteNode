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
        .csrf(csrf -> csrf.disable()) // Disable CSRF for stateless REST APIs
        // Session Management
        .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
        // Authorization Rules
        .authorizeHttpRequests(auth -> auth
            // '/unauthenticated' was permitAll() but no such endpoint exists - removed in P1
            // (docs/MASTER_PLAN.md 5.3). Everything below /login/** stays public for the OIDC flow.
            .requestMatchers("/login/**").permitAll()
            .anyRequest().authenticated()
        )
        // OAuth2 Login
        .oauth2Login(Customizer.withDefaults())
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

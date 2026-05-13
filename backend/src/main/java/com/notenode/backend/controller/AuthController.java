package com.notenode.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;



import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;



import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import java.time.Duration;

// TODO: remove not needed
import com.notenode.backend.exception.UnauthorizedException;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Cookie;

@RestController
public class AuthController {

    @GetMapping("/check-auth")
    public  ResponseEntity<Map<String, Object>>  checkAuth(HttpServletResponse response, Authentication authentication,
                                                            @RegisteredOAuth2AuthorizedClient("keycloak") OAuth2AuthorizedClient authorizedClient,
                                                            @RequestParam(value = "redirect", required = false) String redirect) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "User is not authenticated"));
        }

        if (authentication instanceof JwtAuthenticationToken jwtToken) {
            // Return the JWT token claims
            return ResponseEntity.ok(Map.of(
                    "status", "authenticated",
                    "username", jwtToken.getName(),
                    "token", jwtToken.getToken().getTokenValue(),
                    "authorities", jwtToken.getAuthorities(),
                    "claims", jwtToken.getTokenAttributes()
            ));
        }
         else if (authentication instanceof OAuth2AuthenticationToken oauth2Token) {
            // Handle OAuth2 Authentication
            Map<String, Object> oauth2Details = new HashMap<>();
            oauth2Details.put("status", "authenticated");
            oauth2Details.put("username", oauth2Token.getName());
            oauth2Details.put("authorities", oauth2Token.getAuthorities());
            oauth2Details.put("authorizedClientRegistrationId", oauth2Token.getAuthorizedClientRegistrationId());

            // Retrieve OAuth2-specific attributes
            oauth2Details.put("attributes", oauth2Token.getPrincipal().getAttributes());


            // Extract the JWT tokens after successful OAuth2 login
            OidcUser user = (OidcUser) authentication.getPrincipal();

            // Extract the ID token from the OidcUser
            OidcIdToken idToken = user.getIdToken();
            
            /*
              if (idToken != null) {
                // You can now access the JWT token and its claims
                String tokenValue = idToken.getTokenValue();  // The raw JWT token string
                Map<String, Object> claims = idToken.getClaims();  // JWT claims

                // Return the extracted token and claims
                return Map.of(
                    "status", "authenticated",
                    "username", oidcUser.getName(),
                    "token", tokenValue,
                    "claims", claims
                );
            }
             */

            // NOT NEEDED !
            /*
            // Extract the Access Token (JWT) from OAuth2AuthorizedClient
            String accessTokenValue = authorizedClient.getAccessToken().getTokenValue();


            
            // Set tokens in HTTP-only cookies
            ResponseCookie idTokenCookie = ResponseCookie.from("notenode_id_token", idToken.getTokenValue())
            .httpOnly(true)
            .secure(false) // true in production
            .path("/")
            .maxAge(Duration.ofHours(8))
            .sameSite("Lax")
            .build();

            response.addHeader(HttpHeaders.SET_COOKIE, idTokenCookie.toString());

           ResponseCookie accessTokenCookie = ResponseCookie.from("notenode_access_token", accessTokenValue)
            .httpOnly(true)
            .secure(false)
            .path("/")
            .maxAge(Duration.ofHours(8))
            .sameSite("Lax")
            .build();

            response.addHeader(HttpHeaders.SET_COOKIE, accessTokenCookie.toString());

            // If a "redirect" parameter is provided, redirect to the specified URL
            if (redirect != null && !redirect.isEmpty()) {
                return ResponseEntity.status(HttpStatus.FOUND)  // HTTP 302 Redirect
                .header(HttpHeaders.LOCATION, redirect)
                .build();
            }

            */
            return ResponseEntity.ok(oauth2Details);
        } 
        else if (authentication instanceof UsernamePasswordAuthenticationToken usernamePasswordToken) {
            // Handle cases where basic auth or other types of authentication are used
            return ResponseEntity.ok(Map.of(
                    "status", "authenticated",
                    "username", usernamePasswordToken.getName(),
                    "authorities", usernamePasswordToken.getAuthorities().toString(),
                    "details", usernamePasswordToken.getDetails().toString()
            ));
        } 
        else {
            // Handle other Authentication types
            return ResponseEntity.ok(Map.of(
                    "status", "authenticated",
                    "type", authentication.getClass().getSimpleName(),
                    "username", authentication.getName(),
                    "authorities", authentication.getAuthorities().toString()
            ));
        }
    }
}

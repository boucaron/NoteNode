package com.notenode.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.HashMap;
import java.util.Map;

// TODO: remove not needed
import com.notenode.backend.exception.UnauthorizedException;

@RestController
public class AuthController {

    @GetMapping("/check-auth")
    public  ResponseEntity<Map<String, Object>>  checkAuth(Authentication authentication) {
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

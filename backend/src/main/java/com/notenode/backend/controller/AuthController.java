package com.notenode.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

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

        // Fallback: return minimal info
        return ResponseEntity.ok(Map.of(
                "status", "authenticated",
                "username", authentication.getName()
        ));
    }
}

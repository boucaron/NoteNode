package com.notenode.backend.controller;

import java.net.URI;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Session / authentication info endpoint.
 *
 * The server-side session (set by spring-boot-starter-oauth2-client during the OIDC login) is the
 * only credential the SPA relies on today - see decision D3 in docs/MASTER_PLAN.md 4.
 * The previously commented-out "put id_token / access_token in HttpOnly cookies" experiment was
 * removed in P1 (docs/MASTER_PLAN.md 5.3); it is preserved in git history
 * (commit 87fdffa^ and earlier) if the Bearer + refresh epic (P6) ever wants it back.
 */
@RestController
public class AuthController {

    @GetMapping("/check-auth")
    public ResponseEntity<Map<String, Object>> checkAuth(
            Authentication authentication,
            @RequestParam(value = "redirect", required = false) String redirect) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "User is not authenticated"));
        }

        if (authentication instanceof OAuth2AuthenticationToken oauth2Token) {
            // OAuth2/OIDC login: keep the session, optionally bounce the browser back to the SPA.
            if (redirect != null && !redirect.isEmpty()) {
                return ResponseEntity.status(HttpStatus.FOUND)
                        .location(URI.create(redirect))
                        .build();
            }
            return ResponseEntity.status(HttpStatus.OK)
                    // P1 rule: payload shape must stay identical to the 3.5.16 baseline
                    // (docs/MASTER_PLAN.md 4 'refactor = behaviour-preserving'). Adding the username
                    // here is a P3 item, not a P1 one.
                    .body(Map.of("ok", "User is authenticated"));
        }

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("error", "User is not authenticated - no such auth"));
    }
}

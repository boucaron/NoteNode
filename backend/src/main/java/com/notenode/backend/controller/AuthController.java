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

import com.notenode.backend.exception.UnauthorizedException;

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

    /**
     * P5.9 commit C2 (the user's B1 ruling, logs/p5_f637_answer_A2_B1_verbatim.txt): the two refusal bodies of this
     * endpoint stop being hand-written Maps. They are thrown as {@link UnauthorizedException} - the class this codebase
     * has carried with no call site since P1 - and {@code ApiProblemAdvice} answers them as the one RFC-9457
     * ProblemDetail every refusal this app now writes shares (ruling A, logs/p5_f614_answer_item1_A_verbatim.txt: the
     * ProblemDetail REPLACES the hand-written body on every moved path; ruling 4 "USE",
     * logs/p5_f616_answer_items2to5_verbatim.txt item 4: the class is wired in, not deleted).
     *
     * WHAT MOVES AND WHAT DOES NOT: the two 401 answers move. The 200 body {@code {"ok":"User is authenticated"}} and the
     * 302 redirect are SUCCESS shapes and are untouched - the 200 one is pinned by the P1 rule quoted below and by the
     * capture pair, and C2 is a fold of refusals, not of successes. THE SENTENCES ARE THE ONES THIS ENDPOINT ALREADY WROTE,
     * kept verbatim in {@code detail} because C2 changes SHAPE only; the two sentences this rung is ruled to rewrite are
     * the two upload refusals, and they move in C3, not here.
     *
     * THE PAIR CONSEQUENCE, written here so the commit cannot hide it: the line this endpoint contributes to
     * docs/baseline (GET /check-auth, 401, the "no such auth" body, 52 B, canonical hash d2e8196e8cd1a875 as recorded in
     * docs/baseline/auth-shapes-20261024-p5.12.txt) MOVES once this code is live. That move is DATA (G27 / G55 / G56), it
     * is proved off SAVED BODIES and their hashes and never off a probe line, and NOTHING of it is live yet: backend 3736
     * (booted 24/10/2026 14:17:31) still serves the classes it loaded before this advice existed, and a restart is the
     * user's word alone.
     */
    @GetMapping("/check-auth")
    public ResponseEntity<Map<String, Object>> checkAuth(
            Authentication authentication,
            @RequestParam(value = "redirect", required = false) String redirect) {

        if (authentication == null || !authentication.isAuthenticated()) {
            // C2: thrown, not returned. ApiProblemAdvice answers it - see the measured mapping there.
            throw new UnauthorizedException("User is not authenticated");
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

        // C2: the branch a Bearer-authenticated request actually lands on (a JwtAuthenticationToken is authenticated but
        // is NOT an OAuth2AuthenticationToken) - the branch the capture pair records at 52 B. Thrown now, same sentence.
        throw new UnauthorizedException("User is not authenticated - no such auth");
    }
}

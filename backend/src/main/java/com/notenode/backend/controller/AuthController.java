package main.java.com.notenode.backend.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import main.java.com.notenode.backend.exception.UnauthorizedException;

@RestController
public class AuthController {

    @GetMapping("/check-auth")
    public String checkAuth(Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated()) {
            return "Authenticated";
        } else {
            throw new UnauthorizedException("Not authenticated");
        }
    }
}

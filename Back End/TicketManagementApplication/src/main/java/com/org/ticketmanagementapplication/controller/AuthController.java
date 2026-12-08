package com.org.ticketmanagementapplication.controller;


import com.org.ticketmanagementapplication.DTO.LoginRequest;
import com.org.ticketmanagementapplication.DTO.LoginResponse;
import com.org.ticketmanagementapplication.DTO.UserDto;
import com.org.ticketmanagementapplication.service.AuthService;
import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) { this.authService = authService; }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserDto me(Authentication authentication) {
        return authService.me(authentication.getName());
    }
}

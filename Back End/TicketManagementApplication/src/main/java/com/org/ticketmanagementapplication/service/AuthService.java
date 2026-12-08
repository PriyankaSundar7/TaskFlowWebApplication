package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.LoginRequest;
import com.org.ticketmanagementapplication.DTO.LoginResponse;
import com.org.ticketmanagementapplication.DTO.UserDto;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                //.filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .filter(u-> request.password().equals(u.getPassword()))
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        return new LoginResponse(
                jwtService.generateAccessToken(user),
                jwtService.generateRefreshToken(user),
                new UserDto(user.getId(), user.getName(), user.getRole()));
    }

    public UserDto me(String email) {
        User u = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("User not found"));
        return new UserDto(u.getId(), u.getName(), u.getRole());
    }
}
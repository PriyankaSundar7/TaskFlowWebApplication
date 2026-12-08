package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password) {}


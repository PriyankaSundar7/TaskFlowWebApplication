package com.org.ticketmanagementapplication.DTO;

public record LoginResponse(String accessToken, String refreshToken, UserDto user) {}

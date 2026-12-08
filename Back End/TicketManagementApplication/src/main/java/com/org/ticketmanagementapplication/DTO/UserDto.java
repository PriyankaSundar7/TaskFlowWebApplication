package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.Role;

public record UserDto(Long id, String userName, Role role) {}

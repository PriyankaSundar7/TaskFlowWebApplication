package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.Role;

public record ProjectMemberDto(Long id, String name, String email, Role role) {
}

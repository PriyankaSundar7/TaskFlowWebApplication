package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.ProjectStatus;

import java.time.LocalDateTime;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        ProjectStatus status,
        Long ownerId,
        String ownerName,
        int memberCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}

package com.org.ticketmanagementapplication.DTO;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        String type,
        String message,
        Long ticketId,
        String ticketTitle,
        boolean read,
        LocalDateTime createdAt
) {
}

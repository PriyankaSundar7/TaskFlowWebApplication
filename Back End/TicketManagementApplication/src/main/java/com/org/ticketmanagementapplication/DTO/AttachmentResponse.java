package com.org.ticketmanagementapplication.DTO;

import java.time.LocalDateTime;

public record AttachmentResponse(
        Long id,
        String fileName,
        String contentType,
        long size,
        Long ticketId,
        Long uploaderId,
        String uploaderName,
        LocalDateTime createdAt
) {
}

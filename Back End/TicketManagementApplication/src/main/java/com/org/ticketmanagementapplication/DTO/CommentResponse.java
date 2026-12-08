package com.org.ticketmanagementapplication.DTO;

import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        String content,
        Long ticketId,
        Long authorId,
        String authorName,
        LocalDateTime createdAt
) {
}

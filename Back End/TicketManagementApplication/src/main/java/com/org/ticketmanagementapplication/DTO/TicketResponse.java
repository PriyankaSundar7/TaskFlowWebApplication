package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;

import java.time.LocalDateTime;
import java.util.List;

public record TicketResponse(
        Long id,
        String title,
        String description,
        TicketStatus status,
        TicketPriority priority,
        Long projectId,
        String projectName,
        Long assigneeId,
        String assigneeName,
        Long reporterId,
        String reporterName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<String> checklistItems
) {
}

package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record TicketRequest(
        @NotNull(message = "projectId is required")
        Long projectId,

        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title must be at most 200 characters")
        String title,

        @Size(max = 5000, message = "Description must be at most 5000 characters")
        String description,

        TicketStatus status,

        @NotNull(message = "Priority is required")
        TicketPriority priority,

        Long assigneeId,

        List<@Size(max = 500, message = "Checklist item must be at most 500 characters") String> checklistItems
) {
}

package com.org.ticketmanagementapplication.DTO;

import com.org.ticketmanagementapplication.entity.TicketStatus;
import jakarta.validation.constraints.NotNull;

public record TicketStatusUpdateRequest(
        @NotNull(message = "status is required")
        TicketStatus status
) {
}

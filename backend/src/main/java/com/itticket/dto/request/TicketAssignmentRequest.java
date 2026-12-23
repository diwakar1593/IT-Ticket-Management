package com.itticket.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record TicketAssignmentRequest(

        @NotNull(message = "Assigned user ID is required")
        UUID assignedToUserId,

        @Size(max = 500, message = "Note cannot exceed 500 characters")
        String note

) {
}
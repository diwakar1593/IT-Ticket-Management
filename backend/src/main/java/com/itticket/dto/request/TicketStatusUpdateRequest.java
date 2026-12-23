package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TicketStatusUpdateRequest(

        @NotBlank(message = "Status code is required")
        @Size(max = 30, message = "Status code cannot exceed 30 characters")
        String statusCode,

        @Size(max = 500, message = "Comment cannot exceed 500 characters")
        String comment
) {
}
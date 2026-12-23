package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TicketCommentCreateRequest(

        @NotBlank(message = "Comment cannot be empty")
        @Size(max = 5000, message = "Comment cannot exceed 5000 characters")
        String commentText,

        Boolean internal
) {
    public boolean isInternalComment() {
        return Boolean.TRUE.equals(internal);
    }
}
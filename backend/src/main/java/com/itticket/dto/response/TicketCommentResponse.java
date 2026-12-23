package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record TicketCommentResponse(
        UUID id,
        UUID ticketId,
        UUID authorId,
        String authorName,
        String commentText,
        boolean internal,
        OffsetDateTime createdAt
) {
}
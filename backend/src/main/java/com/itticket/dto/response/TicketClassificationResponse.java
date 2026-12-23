package com.itticket.dto.response;

import java.util.UUID;

public record TicketClassificationResponse(
        UUID ticketId,
        UUID priorityId,
        String priorityCode,
        UUID categoryId,
        String categoryName
) {
}
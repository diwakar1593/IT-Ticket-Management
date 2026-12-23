package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record TicketHistoryPageResponse(
        UUID id,
        UUID ticketId,
        UUID changedByUserId,
        String changedByName,
        String fieldName,
        String oldValue,
        String newValue,
        OffsetDateTime changedAt
) {
}
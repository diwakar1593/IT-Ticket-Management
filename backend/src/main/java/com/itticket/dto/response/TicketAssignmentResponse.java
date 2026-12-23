package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record TicketAssignmentResponse(
        UUID id,
        UUID ticketId,
        Long ticketNumber,
        UUID assignedToUserId,
        String assignedToName,
        UUID assignedByUserId,
        String assignedByName,
        OffsetDateTime assignedAt,
        OffsetDateTime unassignedAt,
        String note,
        boolean current
) {
}
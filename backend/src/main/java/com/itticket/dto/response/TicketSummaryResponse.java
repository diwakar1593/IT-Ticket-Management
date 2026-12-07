
package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Lightweight response DTO for ticket lists and dashboards.
 *
 * Contains only the information required to display
 * a ticket in a table, card, or dashboard.
 */
public record TicketSummaryResponse(

    // Internal ticket identifier.
    UUID id,

    // Human-readable ticket number.
    Long ticketNumber,

    // Ticket title.
    String title,

    // Requester information.
    String requesterName,

    // Assigned support engineer.
    // Null when the ticket has not been assigned.
    String assignedToName,

    // Category information.
    String categoryName,

    // Status information.
    String statusCode,
    String statusName,

    // Priority information.
    String priorityCode,
    String priorityName,

    // Ticket timestamps.
    OffsetDateTime dueAt,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt

) {
}

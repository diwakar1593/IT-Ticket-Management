package com.itticket.mapper;

import com.itticket.dto.response.TicketResponse;
import com.itticket.dto.response.TicketSummaryResponse;
import com.itticket.entity.Ticket;
import org.springframework.stereotype.Component;

/**
 * Converts Ticket entities into API response DTOs.
 *
 * Keeping mapping logic separate makes the service layer cleaner
 * and prevents JPA entities from being returned directly by APIs.
 */
@Component
public class TicketResponseMapper {

    /**
     * Converts a Ticket entity into a detailed response.
     *
     * @param ticket Ticket entity
     * @return detailed ticket response
     */
    public TicketResponse toResponse(Ticket ticket) {

        return new TicketResponse(
                ticket.getId(),
                ticket.getTicketNumber(),
                ticket.getTitle(),
                ticket.getDescription(),

                ticket.getRequester().getId(),
                ticket.getRequester().getFullName(),

                ticket.getAssignedTo() != null
                        ? ticket.getAssignedTo().getId()
                        : null,

                ticket.getAssignedTo() != null
                        ? ticket.getAssignedTo().getFullName()
                        : null,

                ticket.getCategory().getId(),
                ticket.getCategory().getName(),

                ticket.getStatus().getId(),
                ticket.getStatus().getCode(),
                ticket.getStatus().getName(),

                ticket.getPriority().getId(),
                ticket.getPriority().getCode(),
                ticket.getPriority().getName(),

                ticket.getDueAt(),
                ticket.getResolvedAt(),
                ticket.getClosedAt(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                ticket.getVersion()
        );
    }

    /**
     * Converts a Ticket entity into a lightweight summary response.
     *
     * Used for ticket listing screens where all ticket details
     * are not required.
     *
     * @param ticket Ticket entity
     * @return ticket summary response
     */
    public TicketSummaryResponse toSummaryResponse(Ticket ticket) {

        return new TicketSummaryResponse(
                ticket.getId(),
                ticket.getTicketNumber(),
                ticket.getTitle(),

                ticket.getRequester().getFullName(),

                ticket.getAssignedTo() != null
                        ? ticket.getAssignedTo().getFullName()
                        : null,

                ticket.getCategory().getName(),

                ticket.getStatus().getCode(),
                ticket.getStatus().getName(),

                ticket.getPriority().getCode(),
                ticket.getPriority().getName(),

                ticket.getDueAt(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt()
        );
    }
}
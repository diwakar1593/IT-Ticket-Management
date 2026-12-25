
package com.itticket.service;

import com.itticket.dto.request.TicketStatusUpdateRequest;
import com.itticket.dto.response.TicketHistoryResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketHistory;
import com.itticket.entity.TicketStatus;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketHistoryRepository;
import com.itticket.repository.TicketRepository;
import com.itticket.repository.TicketStatusRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class TicketStatusService {

    private final TicketRepository ticketRepository;
    private final TicketStatusRepository ticketStatusRepository;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final AppUserRepository appUserRepository;
    private final TicketAuditService ticketAuditService;
    private final TicketAccessService accessService;

    // Defines all permitted ticket status transitions.
    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS =
            Map.of(
                    "NEW", Set.of("OPEN", "REJECTED"),
                    "OPEN", Set.of("IN_PROGRESS", "PENDING", "REJECTED"),
                    "IN_PROGRESS", Set.of("PENDING", "RESOLVED", "REJECTED"),
                    "PENDING", Set.of("OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"),
                    "RESOLVED", Set.of("OPEN", "CLOSED")
            );

    // Only these statuses are permanently terminal.
    private static final Set<String> TERMINAL_STATUSES =
            Set.of("CLOSED", "REJECTED");

    public TicketStatusService(
            TicketRepository ticketRepository,
            TicketStatusRepository ticketStatusRepository,
            TicketHistoryRepository ticketHistoryRepository,
            AppUserRepository appUserRepository,
            TicketAuditService ticketAuditService,
            TicketAccessService accessService) {

        this.ticketRepository = ticketRepository;
        this.ticketStatusRepository = ticketStatusRepository;
        this.ticketHistoryRepository = ticketHistoryRepository;
        this.appUserRepository = appUserRepository;
        this.ticketAuditService = ticketAuditService;
        this.accessService = accessService;
    }

    @Transactional
    public TicketHistoryResponse updateStatus(
            UUID ticketId,
            TicketStatusUpdateRequest request) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Ticket not found: " + ticketId));

        // Verify current user's access to this ticket.
        accessService.getAccessibleTicket(ticketId);

        String newCode = request.statusCode()
                .trim()
                .toUpperCase(Locale.ROOT);

        TicketStatus newStatus = ticketStatusRepository
                .findByCode(newCode)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Ticket status not found: " + newCode));

        TicketStatus oldStatus = ticket.getStatus();

        if (oldStatus == null) {
            throw new BusinessException(
                    "Ticket does not have a current status.");
        }

        String oldCode = oldStatus.getCode()
                .toUpperCase(Locale.ROOT);

        // Prevent updating to the same status.
        if (oldCode.equals(newCode)) {
            throw new BusinessException(
                    "Ticket is already in status " + newCode + ".");
        }

        // CLOSED and REJECTED cannot transition further.
        if (TERMINAL_STATUSES.contains(oldCode)) {
            throw new BusinessException(
                    "Cannot change a ticket from terminal status "
                            + oldCode + ".");
        }

        // Validate the requested transition.
        Set<String> allowed =
                ALLOWED_TRANSITIONS.getOrDefault(oldCode, Set.of());

        if (!allowed.contains(newCode)) {
            throw new BusinessException(
                    "Invalid status transition from "
                            + oldCode + " to " + newCode + ".");
        }

        AppUser changedBy = getCurrentUser();

        OffsetDateTime now = OffsetDateTime.now();

        // Update ticket status.
        ticket.setStatus(newStatus);

        // Maintain resolution timestamp.
        if ("RESOLVED".equals(newCode)) {
            ticket.setResolvedAt(now);
        } else if ("OPEN".equals(newCode)
                || "IN_PROGRESS".equals(newCode)
                || "PENDING".equals(newCode)) {

            ticket.setResolvedAt(null);
            ticket.setClosedAt(null);
        }

        // Maintain closure timestamp.
        if ("CLOSED".equals(newCode)) {
            ticket.setClosedAt(now);
        }

        ticketRepository.save(ticket);

        // Record status transition in audit history.
        TicketHistory savedHistory = ticketAuditService.record(
                ticket,
                changedBy,
                "status",
                oldCode,
                newCode
        );

        return toResponse(savedHistory);
    }

    @Transactional(readOnly = true)
    public List<TicketHistoryResponse> getTicketHistory(UUID ticketId) {

        accessService.getAccessibleTicket(ticketId);

        return ticketHistoryRepository
                .findByTicket_IdOrderByChangedAtDesc(ticketId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private AppUser getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessException(
                    "Authenticated user could not be identified.");
        }

        return appUserRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Current user not found."));
    }

    private TicketHistoryResponse toResponse(TicketHistory history) {

        AppUser changedBy = history.getChangedBy();

        return new TicketHistoryResponse(
                history.getId(),
                history.getTicket().getId(),
                changedBy != null ? changedBy.getId() : null,
                changedBy != null ? changedBy.getFullName() : "System",
                history.getFieldName(),
                history.getOldValue(),
                history.getNewValue(),
                history.getChangedAt()
        );
    }
}

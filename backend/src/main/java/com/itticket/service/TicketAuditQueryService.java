package com.itticket.service;

import com.itticket.dto.response.TicketHistoryPageResponse;
import com.itticket.entity.TicketHistory;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.TicketHistoryRepository;
import com.itticket.repository.TicketRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class TicketAuditQueryService {

    private final TicketAccessService accessService;
    private final TicketHistoryRepository historyRepository;
    private final TicketRepository ticketRepository;

    public TicketAuditQueryService(
            TicketAccessService accessService,
            TicketHistoryRepository historyRepository,
            TicketRepository ticketRepository) {
        this.accessService = accessService;
        this.historyRepository = historyRepository;
        this.ticketRepository = ticketRepository;
    }

    @Transactional(readOnly = true)
    public Page<TicketHistoryPageResponse> getHistory(
            UUID ticketId, int page, int size) {

        accessService.getAccessibleTicket(ticketId);

        return historyRepository
                .findByTicket_IdOrderByChangedAtDesc(
                        ticketId, PageRequest.of(page, size))
                .map(this::toResponse);
    }

    private TicketHistoryPageResponse toResponse(TicketHistory history) {
        return new TicketHistoryPageResponse(
                history.getId(),
                history.getTicket().getId(),
                history.getChangedBy() != null
                        ? history.getChangedBy().getId() : null,
                history.getChangedBy() != null
                        ? history.getChangedBy().getFullName() : "System",
                history.getFieldName(),
                history.getOldValue(),
                history.getNewValue(),
                history.getChangedAt()
        );
    }
}
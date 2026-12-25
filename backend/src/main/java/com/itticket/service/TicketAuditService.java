package com.itticket.service;

import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketHistory;
import com.itticket.repository.TicketHistoryRepository;
import org.springframework.stereotype.Service;

@Service
public class TicketAuditService {

    private final TicketHistoryRepository historyRepository;

    public TicketAuditService(TicketHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    public TicketHistory record(
            Ticket ticket,
            AppUser changedBy,
            String fieldName,
            String oldValue,
            String newValue) {

        TicketHistory history = TicketHistory.create(
                ticket,
                changedBy,
                fieldName,
                oldValue,
                newValue);

        return historyRepository.saveAndFlush(history);
    }
}
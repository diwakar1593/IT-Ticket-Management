package com.itticket.repository;

import com.itticket.entity.TicketHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TicketHistoryRepository
        extends JpaRepository<TicketHistory, UUID> {

    List<TicketHistory> findByTicket_IdOrderByChangedAtDesc(UUID ticketId);

    Page<TicketHistory> findByTicket_IdOrderByChangedAtDesc(
            UUID ticketId, Pageable pageable);
}
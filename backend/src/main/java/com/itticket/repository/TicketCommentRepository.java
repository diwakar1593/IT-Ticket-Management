package com.itticket.repository;

import com.itticket.entity.TicketComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TicketCommentRepository
        extends JpaRepository<TicketComment, UUID> {

    List<TicketComment> findByTicket_IdOrderByCreatedAtAsc(UUID ticketId);

    Page<TicketComment> findByTicket_IdAndInternalFalseOrderByCreatedAtAsc(
            UUID ticketId, Pageable pageable);

    Page<TicketComment> findByTicket_IdOrderByCreatedAtAsc(
            UUID ticketId, Pageable pageable);
}
package com.itticket.repository;

import com.itticket.entity.TicketAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TicketAssignmentRepository
        extends JpaRepository<TicketAssignment, UUID> {

    List<TicketAssignment> findByTicket_IdOrderByAssignedAtDesc(
            UUID ticketId);

    Optional<TicketAssignment> findByTicket_IdAndUnassignedAtIsNull(
            UUID ticketId);
}
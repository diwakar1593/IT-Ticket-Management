package com.itticket.repository;

import com.itticket.entity.Ticket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TicketRepository extends JpaRepository<Ticket, UUID> {

    Optional<Ticket> findByTicketNumber(Long ticketNumber);

    Page<Ticket> findByRequester_Id(UUID requesterId, Pageable pageable);

    Page<Ticket> findByAssignedTo_Id(UUID assignedToId, Pageable pageable);

    Page<Ticket> findByRequester_Department_Id(UUID departmentId, Pageable pageable);
}
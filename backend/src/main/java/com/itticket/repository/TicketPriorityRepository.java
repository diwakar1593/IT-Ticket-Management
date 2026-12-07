package com.itticket.repository;

import com.itticket.entity.TicketPriority;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TicketPriorityRepository
        extends JpaRepository<TicketPriority, UUID> {

    Optional<TicketPriority> findByCode(String code);
}
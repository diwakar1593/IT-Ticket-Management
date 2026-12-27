
package com.itticket.repository;

import com.itticket.entity.TicketPriority;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TicketPriorityRepository
        extends JpaRepository<TicketPriority, UUID> {

    Optional<TicketPriority> findByCode(String code);

    // Fetch priorities in their configured display order.
    List<TicketPriority> findAllByOrderByDisplayOrderAsc();
}

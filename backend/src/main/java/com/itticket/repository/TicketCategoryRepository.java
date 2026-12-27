
package com.itticket.repository;

import com.itticket.entity.TicketCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TicketCategoryRepository
        extends JpaRepository<TicketCategory, UUID> {

    // Fetch only active categories, ordered alphabetically.
    List<TicketCategory> findAllByActiveTrueOrderByNameAsc();
}


package com.itticket.service;

import com.itticket.dto.response.CategoryResponse;
import com.itticket.dto.response.PriorityResponse;
import com.itticket.repository.TicketCategoryRepository;
import com.itticket.repository.TicketPriorityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class TicketLookupService {

    private final TicketCategoryRepository categoryRepository;
    private final TicketPriorityRepository priorityRepository;

    public TicketLookupService(
            TicketCategoryRepository categoryRepository,
            TicketPriorityRepository priorityRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.priorityRepository = priorityRepository;
    }

    public List<CategoryResponse> getActiveCategories() {
        return categoryRepository.findAllByActiveTrueOrderByNameAsc()
                .stream()
                .map(category -> new CategoryResponse(
                        category.getId(),
                        category.getName(),
                        category.getDescription()
                ))
                .toList();
    }

    public List<PriorityResponse> getAllPriorities() {
        return priorityRepository.findAllByOrderByDisplayOrderAsc()
                .stream()
                .map(priority -> new PriorityResponse(
                        priority.getId(),
                        priority.getCode(),
                        priority.getName(),
                        priority.getDisplayOrder()
                ))
                .toList();
    }
}

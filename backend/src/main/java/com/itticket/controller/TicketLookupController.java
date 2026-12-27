
package com.itticket.controller;

import com.itticket.dto.response.CategoryResponse;
import com.itticket.dto.response.PriorityResponse;
import com.itticket.service.TicketLookupService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@SecurityRequirement(name = "Bearer Authentication")
public class TicketLookupController {

    private final TicketLookupService ticketLookupService;

    public TicketLookupController(
            TicketLookupService ticketLookupService
    ) {
        this.ticketLookupService = ticketLookupService;
    }

    @GetMapping("/ticket-categories")
    public List<CategoryResponse> getCategories() {
        return ticketLookupService.getActiveCategories();
    }

    @GetMapping("/ticket-priorities")
    public List<PriorityResponse> getPriorities() {
        return ticketLookupService.getAllPriorities();
    }
}

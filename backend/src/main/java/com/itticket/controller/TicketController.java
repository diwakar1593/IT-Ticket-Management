
package com.itticket.controller;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.response.TicketResponse;
import com.itticket.dto.response.TicketSummaryResponse;
import com.itticket.entity.AppUser;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.service.TicketService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;

/**
 * REST controller for ticket-related APIs.
 *
 * Responsibilities:
 * 1. Accept HTTP requests.
 * 2. Validate request parameters and request bodies.
 * 3. Identify the authenticated requester.
 * 4. Call the TicketService.
 * 5. Return appropriate HTTP responses.
 *
 * Business logic remains inside TicketService.
 */
@RestController
@RequestMapping("/api/v1/tickets")
@Validated
public class TicketController {

    private final TicketService ticketService;
    private final AppUserRepository appUserRepository;

    /**
     * Constructor-based dependency injection.
     */
    public TicketController(
            TicketService ticketService,
            AppUserRepository appUserRepository) {

        this.ticketService = ticketService;
        this.appUserRepository = appUserRepository;
    }

    /**
     * POST /api/v1/tickets
     *
     * Creates a new ticket for the authenticated user.
     *
     * The requester is derived from the JWT authentication.
     * The frontend cannot choose the requester.
     *
     * @param request ticket creation details
     * @param authentication authenticated security identity
     * @return created ticket with HTTP 201
     */
    @PostMapping
    public ResponseEntity<TicketResponse> createTicket(
            @Valid @RequestBody TicketCreateRequest request,
            Authentication authentication) {

        // Get the email of the currently authenticated user.
        String email = authentication.getName();

        // Retrieve the requester from the database.
        AppUser requester = appUserRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Authenticated user not found"
                ));

        // Create the ticket using the trusted requester UUID.
        TicketResponse response = ticketService.createTicket(
                request,
                requester.getId()
        );

        // Return HTTP 201 Created.
        URI location = URI.create(
                "/api/v1/tickets/" + response.id()
        );

        return ResponseEntity.created(location).body(response);
    }

    /**
     * GET /api/v1/tickets/{id}
     *
     * Retrieves complete details of a ticket using its UUID.
     *
     * @param id ticket UUID
     * @return ticket details with HTTP 200
     */
    @GetMapping("/{id}")
    public ResponseEntity<TicketResponse> getTicketById(
            @PathVariable UUID id) {

        TicketResponse response = ticketService.getTicketById(id);

        return ResponseEntity.ok(response);
    }

    /**
     * GET /api/v1/tickets?page=0&size=20
     *
     * Retrieves tickets using pagination.
     *
     * Default page: 0
     * Default size: 20
     * Maximum size: 100
     *
     * Tickets are sorted by creation date, newest first.
     *
     * @param page zero-based page number
     * @param size number of records per page
     * @return paginated ticket summaries with HTTP 200
     */
    @GetMapping
    public ResponseEntity<Page<TicketSummaryResponse>> getTickets(
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "Page number cannot be negative")
            int page,

            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "Page size must be at least 1")
            @Max(value = 100, message = "Page size cannot exceed 100")
            int size) {

        // Build pagination request.
        // Sort newest tickets first.
        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        // Delegate business operation to the service layer.
        Page<TicketSummaryResponse> response =
                ticketService.getTickets(pageable);

        return ResponseEntity.ok(response);
    }
}

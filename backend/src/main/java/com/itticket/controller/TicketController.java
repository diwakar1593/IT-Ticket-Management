
package com.itticket.controller;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.response.TicketResponse;
import com.itticket.dto.response.TicketSummaryResponse;
import com.itticket.entity.AppUser;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.service.TicketService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;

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
import org.springframework.data.domain.Pageable;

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
@Tag(name = "Ticket Management", description = "APIs for creating, retrieving and listing IT tickets")
@SecurityRequirement(name = "Bearer Authentication")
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
         * Creates a new ticket for the authenticated user.
         *
         * The requester is derived from JWT authentication.
         * The frontend cannot choose the requester.
         */
        @PostMapping
        @Operation(summary = "Create a new ticket", description = "Creates a ticket for the currently authenticated user. "
                        + "The requester is identified using the JWT access token.")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "201", description = "Ticket created successfully"),
                        @ApiResponse(responseCode = "400", description = "Invalid ticket request"),
                        @ApiResponse(responseCode = "401", description = "Authentication required or token invalid"),
                        @ApiResponse(responseCode = "404", description = "Authenticated user or referenced resource not found")
        })
        public ResponseEntity<TicketResponse> createTicket(
                        @Valid @RequestBody TicketCreateRequest request,
                        Authentication authentication) {

                String email = authentication.getName();

                AppUser requester = appUserRepository
                                .findByEmailIgnoreCase(email)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Authenticated user not found"));

                TicketResponse response = ticketService.createTicket(
                                request,
                                requester.getId());

                URI location = URI.create(
                                "/api/v1/tickets/" + response.id());

                return ResponseEntity.created(location).body(response);
        }

        /**
         * Retrieves complete details of a ticket using its UUID.
         */
        @GetMapping("/{id}")
        @Operation(summary = "Get ticket by ID", description = "Retrieves the complete details of a ticket using its UUID.")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Ticket retrieved successfully"),
                        @ApiResponse(responseCode = "401", description = "Authentication required or token invalid"),
                        @ApiResponse(responseCode = "404", description = "Ticket not found")
        })
        public ResponseEntity<TicketResponse> getTicketById(
                        @Parameter(description = "Unique UUID of the ticket", required = true, example = "550e8400-e29b-41d4-a716-446655440000") @PathVariable UUID id) {

                TicketResponse response = ticketService.getTicketById(id);

                return ResponseEntity.ok(response);
        }

        /**
         * Retrieves tickets using pagination, sorting and optional filters.
         */
        @GetMapping
        @Operation(summary = "Get tickets", description = "Retrieves ticket summaries using pagination and optional "
                        + "status, priority and category filters. "
                        + "Results are sorted by creation date, newest first. "
                        + "Default page size is 20 and maximum page size is 100.")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Tickets retrieved successfully"),
                        @ApiResponse(responseCode = "400", description = "Invalid pagination or filter parameters"),
                        @ApiResponse(responseCode = "401", description = "Authentication required or token invalid")
        })
        public ResponseEntity<Page<TicketSummaryResponse>> getTickets(
                        @Parameter(description = "Zero-based page number", example = "0") @RequestParam(defaultValue = "0") @Min(0) int page,

                        @Parameter(description = "Number of records per page (1–100)", example = "20") @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,

                        @Parameter(description = "Filter by ticket status", example = "OPEN") @RequestParam(required = false) String status,

                        @Parameter(description = "Filter by ticket priority", example = "HIGH") @RequestParam(required = false) String priority,

                        @Parameter(description = "Filter by category UUID") @RequestParam(required = false) UUID categoryId) {

                Pageable pageable = PageRequest.of(
                                page,
                                size,
                                Sort.by(Sort.Direction.DESC, "createdAt"));

                Page<TicketSummaryResponse> tickets = ticketService.getTickets(
                                pageable,
                                status,
                                priority,
                                categoryId);

                return ResponseEntity.ok(tickets);
        }

}

package com.itticket.controller;

import com.itticket.dto.request.TicketAssignmentRequest;
import com.itticket.dto.response.TicketAssignmentResponse;
import com.itticket.service.TicketAssignmentService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets/{ticketId}/assignments")
@Tag(name = "Ticket Assignments", description = "Ticket assignment management APIs")
@SecurityRequirement(name = "Bearer Authentication")
public class TicketAssignmentController {

    private final TicketAssignmentService assignmentService;

    public TicketAssignmentController(
            TicketAssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_ENGINEER')")
    @Operation(summary = "Assign or reassign a ticket")
    public ResponseEntity<TicketAssignmentResponse> assignTicket(
            @PathVariable UUID ticketId,
            @Valid @RequestBody TicketAssignmentRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(assignmentService.assignTicket(ticketId, request));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get ticket assignment history")
    public ResponseEntity<List<TicketAssignmentResponse>> getHistory(
            @PathVariable UUID ticketId) {

        return ResponseEntity.ok(
                assignmentService.getAssignmentHistory(ticketId)
        );
    }

    @DeleteMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_ENGINEER')")
    @Operation(summary = "Unassign a ticket")
    public ResponseEntity<Void> unassignTicket(
            @PathVariable UUID ticketId) {

        assignmentService.unassignTicket(ticketId);

        return ResponseEntity.noContent().build();
    }
}
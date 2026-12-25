package com.itticket.controller;

import com.itticket.dto.request.TicketStatusUpdateRequest;
import com.itticket.dto.response.TicketHistoryResponse;
import com.itticket.service.TicketStatusService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets")
@SecurityRequirement(name = "Bearer Authentication")
public class TicketStatusController {

    private final TicketStatusService ticketStatusService;

    public TicketStatusController(TicketStatusService ticketStatusService) {
        this.ticketStatusService = ticketStatusService;
    }

    @PatchMapping("/{ticketId}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_ENGINEER')")
    public ResponseEntity<TicketHistoryResponse> updateStatus(
            @PathVariable UUID ticketId,
            @Valid @RequestBody TicketStatusUpdateRequest request) {

        TicketHistoryResponse response =
                ticketStatusService.updateStatus(ticketId, request);

        return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @GetMapping("/{ticketId}/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TicketHistoryResponse>> getTicketHistory(
            @PathVariable UUID ticketId) {

        return ResponseEntity.ok(
                ticketStatusService.getTicketHistory(ticketId));
    }
}
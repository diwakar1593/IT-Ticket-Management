package com.itticket.controller;

import com.itticket.dto.request.TicketClassificationUpdateRequest;
import com.itticket.dto.response.TicketClassificationResponse;
import com.itticket.service.TicketClassificationService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets")
@SecurityRequirement(name = "Bearer Authentication")
public class TicketClassificationController {

    private final TicketClassificationService classificationService;

    public TicketClassificationController(
            TicketClassificationService classificationService) {
        this.classificationService = classificationService;
    }

    @PatchMapping("/{ticketId}/classification")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_ENGINEER')")
    public ResponseEntity<TicketClassificationResponse> updateClassification(
            @PathVariable UUID ticketId,
            @Valid @RequestBody TicketClassificationUpdateRequest request) {

        return ResponseEntity.ok(
                classificationService.updateClassification(ticketId, request));
    }
}
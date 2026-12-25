package com.itticket.controller;

import com.itticket.dto.response.TicketHistoryPageResponse;
import com.itticket.service.TicketAuditQueryService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets/{ticketId}/audit-history")
@Validated
@SecurityRequirement(name = "Bearer Authentication")
public class TicketAuditController {

    private final TicketAuditQueryService auditQueryService;

    public TicketAuditController(TicketAuditQueryService auditQueryService) {
        this.auditQueryService = auditQueryService;
    }

    @GetMapping
    public ResponseEntity<Page<TicketHistoryPageResponse>> getHistory(
            @PathVariable UUID ticketId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {

        return ResponseEntity.ok(
                auditQueryService.getHistory(ticketId, page, size));
    }
}
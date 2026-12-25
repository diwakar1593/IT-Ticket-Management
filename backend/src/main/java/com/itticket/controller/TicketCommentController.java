package com.itticket.controller;

import com.itticket.dto.request.TicketCommentCreateRequest;
import com.itticket.dto.response.TicketCommentResponse;
import com.itticket.service.TicketCommentService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tickets/{ticketId}/comments")
@Validated
@SecurityRequirement(name = "Bearer Authentication")
public class TicketCommentController {

    private final TicketCommentService commentService;

    public TicketCommentController(TicketCommentService commentService) {
        this.commentService = commentService;
    }

    @PostMapping
    public ResponseEntity<TicketCommentResponse> addComment(
            @PathVariable UUID ticketId,
            @Valid @RequestBody TicketCommentCreateRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(commentService.addComment(ticketId, request));
    }

    @GetMapping
    public ResponseEntity<Page<TicketCommentResponse>> getComments(
            @PathVariable UUID ticketId,
            @RequestParam(defaultValue = "0")
            @Min(0) int page,
            @RequestParam(defaultValue = "20")
            @Min(1) @Max(100) int size) {

        return ResponseEntity.ok(
                commentService.getComments(ticketId, page, size));
    }
}
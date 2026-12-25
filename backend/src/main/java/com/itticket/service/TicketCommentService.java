
package com.itticket.service;

import com.itticket.dto.request.TicketCommentCreateRequest;
import com.itticket.dto.response.TicketCommentResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketComment;
import com.itticket.exception.BusinessException;
import com.itticket.repository.TicketCommentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class TicketCommentService {

    private final TicketAccessService accessService;
    private final TicketCommentRepository commentRepository;
    private final TicketAuditService ticketAuditService;

    public TicketCommentService(
            TicketAccessService accessService,
            TicketCommentRepository commentRepository,
            TicketAuditService ticketAuditService) {

        this.accessService = accessService;
        this.commentRepository = commentRepository;
        this.ticketAuditService = ticketAuditService;
    }

    @Transactional
    public TicketCommentResponse addComment(
            UUID ticketId,
            TicketCommentCreateRequest request) {

        // Get the ticket and authenticated user.
        Ticket ticket = accessService.getAccessibleTicket(ticketId);
        AppUser author = accessService.getCurrentUser();

        boolean internal = request.isInternalComment();

        // Validate permission for internal comments.
        if (internal && !accessService.canCreateInternalComments(author)) {
            throw new BusinessException(
                    "You are not allowed to create internal comments.");
        }

        // Create the comment entity.
        TicketComment comment = TicketComment.create(
                ticket,
                author,
                request.commentText().trim(),
                internal
        );

        // Save the comment first.
        TicketComment savedComment =
                commentRepository.saveAndFlush(comment);

        // Record comment creation in ticket audit history.
        // Do not expose the actual comment text in audit history.
        ticketAuditService.record(
                ticket,
                author,
                "COMMENT_ADDED",
                null,
                internal
                        ? "Internal comment added"
                        : "Public comment added"
        );

        // Return the saved comment response.
        return toResponse(savedComment);
    }

    @Transactional(readOnly = true)
    public Page<TicketCommentResponse> getComments(
            UUID ticketId,
            int page,
            int size) {

        accessService.getAccessibleTicket(ticketId);
        AppUser user = accessService.getCurrentUser();

        PageRequest pageable = PageRequest.of(page, size);

        Page<TicketComment> comments;

        // Users with permission can view internal comments.
        if (accessService.canViewInternalComments(user)) {
            comments = commentRepository
                    .findByTicket_IdOrderByCreatedAtAsc(
                            ticketId, pageable);
        } else {
            // Other users can only view public comments.
            comments = commentRepository
                    .findByTicket_IdAndInternalFalseOrderByCreatedAtAsc(
                            ticketId, pageable);
        }

        return comments.map(this::toResponse);
    }

    private TicketCommentResponse toResponse(TicketComment comment) {

        return new TicketCommentResponse(
                comment.getId(),
                comment.getTicket().getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getFullName(),
                comment.getCommentText(),
                Boolean.TRUE.equals(comment.getInternal()),
                comment.getCreatedAt()
        );
    }
}

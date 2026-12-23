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

    public TicketCommentService(
            TicketAccessService accessService,
            TicketCommentRepository commentRepository) {
        this.accessService = accessService;
        this.commentRepository = commentRepository;
    }

    @Transactional
    public TicketCommentResponse addComment(
            UUID ticketId,
            TicketCommentCreateRequest request) {

        Ticket ticket = accessService.getAccessibleTicket(ticketId);
        AppUser author = accessService.getCurrentUser();

        boolean internal = request.isInternalComment();

        if (internal && !accessService.canCreateInternalComments(author)) {
            throw new BusinessException(
                    "You are not allowed to create internal comments.");
        }

        TicketComment comment = TicketComment.create(
                ticket,
                author,
                request.commentText().trim(),
                internal
        );

        return toResponse(commentRepository.save(comment));
    }

    @Transactional(readOnly = true)
    public Page<TicketCommentResponse> getComments(
            UUID ticketId,
            int page,
            int size) {

        TicketAccessService access = accessService;

        access.getAccessibleTicket(ticketId);
        AppUser user = access.getCurrentUser();

        PageRequest pageable = PageRequest.of(page, size);

        Page<TicketComment> comments;

        if (access.canViewInternalComments(user)) {
            comments = commentRepository
                    .findByTicket_IdOrderByCreatedAtAsc(ticketId, pageable);
        } else {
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
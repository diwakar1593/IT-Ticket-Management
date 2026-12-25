
package com.itticket.service;

import com.itticket.dto.request.TicketCommentCreateRequest;
import com.itticket.dto.response.TicketCommentResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketComment;
import com.itticket.enums.UserRole;
import com.itticket.exception.BusinessException;
import com.itticket.repository.TicketCommentRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketCommentServiceTest {

    @Mock
    private TicketAccessService accessService;

    @Mock
    private TicketCommentRepository commentRepository;

    @Mock
    private Ticket ticket;

    @Mock
    private AppUser author;

    @Mock
    private TicketComment savedComment;

    @Mock
    private TicketAuditService ticketAuditService;

    @InjectMocks
    private TicketCommentService commentService;

    private UUID ticketId;
    private UUID commentId;
    private UUID authorId;
    private OffsetDateTime createdAt;

    @BeforeEach
    void setUp() {
        ticketId = UUID.randomUUID();
        commentId = UUID.randomUUID();
        authorId = UUID.randomUUID();
        createdAt = OffsetDateTime.now();

        when(accessService.getAccessibleTicket(ticketId))
                .thenReturn(ticket);

        when(accessService.getCurrentUser())
                .thenReturn(author);
    }

    private void prepareSavedComment(boolean internal) {

        when(commentRepository.saveAndFlush(any(TicketComment.class)))
                .thenReturn(savedComment);

        when(savedComment.getId()).thenReturn(commentId);
        when(savedComment.getTicket()).thenReturn(ticket);
        when(savedComment.getAuthor()).thenReturn(author);
        when(savedComment.getCommentText()).thenReturn("Test comment");
        when(savedComment.getInternal()).thenReturn(internal);
        when(savedComment.getCreatedAt()).thenReturn(createdAt);

        when(ticket.getId()).thenReturn(ticketId);
        when(author.getId()).thenReturn(authorId);
        when(author.getFullName()).thenReturn("Test User");
    }

    @Test
    void shouldCreatePublicCommentSuccessfully() {
        prepareSavedComment(false);

        TicketCommentCreateRequest request = new TicketCommentCreateRequest("  Test comment  ", false);

        TicketCommentResponse response = commentService.addComment(ticketId, request);

        assertNotNull(response);
        assertEquals(commentId, response.id());
        assertEquals(ticketId, response.ticketId());
        assertEquals(authorId, response.authorId());
        assertEquals("Test User", response.authorName());
        assertEquals("Test comment", response.commentText());
        assertFalse(response.internal());

        ArgumentCaptor<TicketComment> captor = ArgumentCaptor.forClass(TicketComment.class);

        verify(commentRepository).saveAndFlush(captor.capture());

        assertEquals("Test comment", captor.getValue().getCommentText());
        assertFalse(captor.getValue().getInternal());
    }

    @Test
    void shouldAllowAuthorizedUserToCreateInternalComment() {
        when(accessService.canCreateInternalComments(author))
                .thenReturn(true);

        prepareSavedComment(true);

        TicketCommentCreateRequest request = new TicketCommentCreateRequest("Internal note", true);

        TicketCommentResponse response = commentService.addComment(ticketId, request);

        assertNotNull(response);
        assertTrue(response.internal());

        verify(commentRepository).saveAndFlush(any(TicketComment.class));
        verify(accessService).canCreateInternalComments(author);
    }

    @Test
    void shouldRejectInternalCommentFromUnauthorizedUser() {
        when(accessService.canCreateInternalComments(author))
                .thenReturn(false);

        TicketCommentCreateRequest request = new TicketCommentCreateRequest("Internal note", true);

        assertThrows(
                BusinessException.class,
                () -> commentService.addComment(ticketId, request));

        verify(commentRepository, never())
                .saveAndFlush(any(TicketComment.class));
    }

    @Test
    void shouldReturnOnlyPublicCommentsForEmployee() {
        when(accessService.canViewInternalComments(author))
                .thenReturn(false);

        PageRequest pageable = PageRequest.of(0, 10);

        when(commentRepository
                .findByTicket_IdAndInternalFalseOrderByCreatedAtAsc(
                        ticketId, pageable))
                .thenReturn(new PageImpl<>(List.of()));

        Page<TicketCommentResponse> result = commentService.getComments(ticketId, 0, 10);

        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(commentRepository)
                .findByTicket_IdAndInternalFalseOrderByCreatedAtAsc(
                        ticketId, pageable);

        verify(commentRepository, never())
                .findByTicket_IdOrderByCreatedAtAsc(
                        eq(ticketId), any(PageRequest.class));
    }

    @Test
    void shouldReturnAllCommentsForAuthorizedStaff() {
        when(accessService.canViewInternalComments(author))
                .thenReturn(true);

        PageRequest pageable = PageRequest.of(0, 10);

        when(commentRepository
                .findByTicket_IdOrderByCreatedAtAsc(ticketId, pageable))
                .thenReturn(new PageImpl<>(List.of()));

        Page<TicketCommentResponse> result = commentService.getComments(ticketId, 0, 10);

        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(commentRepository)
                .findByTicket_IdOrderByCreatedAtAsc(ticketId, pageable);

        verify(commentRepository, never())
                .findByTicket_IdAndInternalFalseOrderByCreatedAtAsc(
                        eq(ticketId), any(PageRequest.class));
    }
}

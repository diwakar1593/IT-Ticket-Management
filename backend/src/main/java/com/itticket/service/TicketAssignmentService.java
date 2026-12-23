
package com.itticket.service;

import com.itticket.dto.request.TicketAssignmentRequest;
import com.itticket.dto.response.TicketAssignmentResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketAssignment;
import com.itticket.enums.UserRole;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketAssignmentRepository;
import com.itticket.repository.TicketRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class TicketAssignmentService {

    private final TicketRepository ticketRepository;
    private final AppUserRepository userRepository;
    private final TicketAssignmentRepository assignmentRepository;
    private final TicketAuditService ticketAuditService;
    private final TicketAccessService accessService;

    public TicketAssignmentService(
            TicketRepository ticketRepository,
            AppUserRepository userRepository,
            TicketAssignmentRepository assignmentRepository,
            TicketAuditService ticketAuditService,
            TicketAccessService accessService) {

        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.assignmentRepository = assignmentRepository;
        this.ticketAuditService = ticketAuditService;
        this.accessService = accessService;
    }

    @Transactional
    public TicketAssignmentResponse assignTicket(
            UUID ticketId,
            TicketAssignmentRequest request) {

        Ticket ticket = getTicket(ticketId);
        AppUser assignedBy = getCurrentUser();

        validateAssignmentPermission(ticket, assignedBy);

        AppUser previousAssignee = ticket.getAssignedTo();
        AppUser assignedTo = getActiveEngineer(request.assignedToUserId());

        assignmentRepository
                .findByTicket_IdAndUnassignedAtIsNull(ticketId)
                .ifPresent(previous -> {
                    previous.setUnassignedAt(OffsetDateTime.now());
                    assignmentRepository.save(previous);
                });

        TicketAssignment assignment = TicketAssignment.create(
                ticket,
                assignedTo,
                assignedBy,
                request.note()
        );

        ticket.setAssignedTo(assignedTo);
        ticketRepository.save(ticket);

        TicketAssignment savedAssignment =
                assignmentRepository.save(assignment);

        ticketAuditService.record(
                ticket,
                assignedBy,
                "assignment",
                previousAssignee != null
                        ? previousAssignee.getFullName() : null,
                assignedTo.getFullName()
        );

        return toResponse(savedAssignment);
    }

    @Transactional(readOnly = true)
    public List<TicketAssignmentResponse> getAssignmentHistory(
            UUID ticketId) {

        accessService.getAccessibleTicket(ticketId);

        return assignmentRepository
                .findByTicket_IdOrderByAssignedAtDesc(ticketId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void unassignTicket(UUID ticketId) {

        Ticket ticket = getTicket(ticketId);
        AppUser changedBy = getCurrentUser();

        validateAssignmentPermission(ticket, changedBy);

        AppUser previousAssignee = ticket.getAssignedTo();

        TicketAssignment assignment = assignmentRepository
                .findByTicket_IdAndUnassignedAtIsNull(ticketId)
                .orElseThrow(() ->
                        new BusinessException(
                                "Ticket does not have an active assignment"
                        )
                );

        assignment.setUnassignedAt(OffsetDateTime.now());
        assignmentRepository.save(assignment);

        ticket.setAssignedTo(null);
        ticketRepository.save(ticket);

        ticketAuditService.record(
                ticket,
                changedBy,
                "assignment",
                previousAssignee != null
                        ? previousAssignee.getFullName() : null,
                null
        );
    }

    private void validateAssignmentPermission(
            Ticket ticket,
            AppUser currentUser) {

        if (currentUser.getRole() == UserRole.ADMIN) {
            return;
        }

        if (currentUser.getRole() == UserRole.SUPPORT_ENGINEER
                && ticket.getAssignedTo() != null
                && ticket.getAssignedTo().getId()
                .equals(currentUser.getId())) {
            return;
        }

        throw new BusinessException(
                "You are not authorized to modify this ticket assignment."
        );
    }

    private Ticket getTicket(UUID ticketId) {

        return ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Ticket not found: " + ticketId
                        )
                );
    }

    private AppUser getActiveEngineer(UUID userId) {

        AppUser user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found: " + userId
                        )
                );

        if (!user.isActive()) {
            throw new BusinessException(
                    "Cannot assign ticket to an inactive user"
            );
        }

        if (user.getRole() != UserRole.SUPPORT_ENGINEER) {
            throw new BusinessException(
                    "Tickets can only be assigned to support engineers"
            );
        }

        return user;
    }

    private AppUser getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated()) {
            throw new BusinessException(
                    "Authenticated user not found"
            );
        }

        return userRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Current user not found"
                        )
                );
    }

    private TicketAssignmentResponse toResponse(
            TicketAssignment assignment) {

        AppUser assignedTo = assignment.getAssignedTo();
        AppUser assignedBy = assignment.getAssignedBy();

        return new TicketAssignmentResponse(
                assignment.getId(),
                assignment.getTicket().getId(),
                assignment.getTicket().getTicketNumber(),
                assignedTo.getId(),
                assignedTo.getFullName(),
                assignedBy != null ? assignedBy.getId() : null,
                assignedBy != null ? assignedBy.getFullName() : null,
                assignment.getAssignedAt(),
                assignment.getUnassignedAt(),
                assignment.getNote(),
                assignment.getUnassignedAt() == null
        );
    }
}

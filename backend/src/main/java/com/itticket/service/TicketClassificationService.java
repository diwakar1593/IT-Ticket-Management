
package com.itticket.service;

import com.itticket.dto.request.TicketClassificationUpdateRequest;
import com.itticket.dto.response.TicketClassificationResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketCategory;
import com.itticket.entity.TicketPriority;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketCategoryRepository;
import com.itticket.repository.TicketPriorityRepository;
import com.itticket.repository.TicketRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class TicketClassificationService {

    private final TicketRepository ticketRepository;
    private final TicketPriorityRepository priorityRepository;
    private final TicketCategoryRepository categoryRepository;
    private final AppUserRepository appUserRepository;
    private final TicketAuditService ticketAuditService;
    private final TicketAccessService accessService;

    public TicketClassificationService(
            TicketRepository ticketRepository,
            TicketPriorityRepository priorityRepository,
            TicketCategoryRepository categoryRepository,
            AppUserRepository appUserRepository,
            TicketAuditService ticketAuditService,
            TicketAccessService accessService) {

        this.ticketRepository = ticketRepository;
        this.priorityRepository = priorityRepository;
        this.categoryRepository = categoryRepository;
        this.appUserRepository = appUserRepository;
        this.ticketAuditService = ticketAuditService;
        this.accessService = accessService;
    }

    @Transactional
    public TicketClassificationResponse updateClassification(
            UUID ticketId,
            TicketClassificationUpdateRequest request) {

        if (!request.hasAtLeastOneValue()) {
            throw new BusinessException(
                    "At least one of priorityId or categoryId must be provided.");
        }

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Ticket not found: " + ticketId));

        accessService.getAccessibleTicket(ticketId);

        AppUser changedBy = getCurrentUser();

        String oldPriorityCode = null;
        String newPriorityCode = null;

        String oldCategoryName = null;
        String newCategoryName = null;

        boolean priorityChanged = false;
        boolean categoryChanged = false;

        // Update priority.
        if (request.priorityId() != null) {

            TicketPriority newPriority = priorityRepository
                    .findById(request.priorityId())
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "Priority not found: " + request.priorityId()));

            TicketPriority oldPriority = ticket.getPriority();

            if (oldPriority == null
                    || !oldPriority.getId().equals(newPriority.getId())) {

                oldPriorityCode = oldPriority != null
                        ? oldPriority.getCode() : null;

                newPriorityCode = newPriority.getCode();

                ticket.setPriority(newPriority);
                priorityChanged = true;
            }
        }

        // Update category.
        if (request.categoryId() != null) {

            TicketCategory newCategory = categoryRepository
                    .findById(request.categoryId())
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "Category not found: " + request.categoryId()));

            if (!Boolean.TRUE.equals(newCategory.getActive())) {
                throw new BusinessException(
                        "Cannot assign an inactive ticket category.");
            }

            TicketCategory oldCategory = ticket.getCategory();

            if (oldCategory == null
                    || !oldCategory.getId().equals(newCategory.getId())) {

                oldCategoryName = oldCategory != null
                        ? oldCategory.getName() : null;

                newCategoryName = newCategory.getName();

                ticket.setCategory(newCategory);
                categoryChanged = true;
            }
        }

        // Persist the ticket changes.
        ticketRepository.save(ticket);

        // Record priority change.
        if (priorityChanged) {
            ticketAuditService.record(
                    ticket,
                    changedBy,
                    "priority",
                    oldPriorityCode,
                    newPriorityCode
            );
        }

        // Record category change.
        if (categoryChanged) {
            ticketAuditService.record(
                    ticket,
                    changedBy,
                    "category",
                    oldCategoryName,
                    newCategoryName
            );
        }

        return new TicketClassificationResponse(
                ticket.getId(),
                ticket.getPriority() != null
                        ? ticket.getPriority().getId() : null,
                ticket.getPriority() != null
                        ? ticket.getPriority().getCode() : null,
                ticket.getCategory() != null
                        ? ticket.getCategory().getId() : null,
                ticket.getCategory() != null
                        ? ticket.getCategory().getName() : null
        );
    }

    private AppUser getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessException(
                    "Authenticated user could not be identified.");
        }

        return appUserRepository
                .findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Current user not found."));
    }
}

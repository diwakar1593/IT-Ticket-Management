
package com.itticket.service;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.response.TicketResponse;
import com.itticket.dto.response.TicketSummaryResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketCategory;
import com.itticket.entity.TicketHistory;
import com.itticket.entity.TicketPriority;
import com.itticket.entity.TicketStatus;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.TicketResponseMapper;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketCategoryRepository;
import com.itticket.repository.TicketHistoryRepository;
import com.itticket.repository.TicketPriorityRepository;
import com.itticket.repository.TicketRepository;
import com.itticket.repository.TicketStatusRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.itticket.dto.response.TicketSummaryResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Contains business logic for IT ticket operations.
 */
@Service
public class TicketService {

        private final TicketRepository ticketRepository;
        private final AppUserRepository appUserRepository;
        private final TicketCategoryRepository categoryRepository;
        private final TicketPriorityRepository priorityRepository;
        private final TicketStatusRepository statusRepository;
        private final TicketHistoryRepository historyRepository;
        private final TicketResponseMapper ticketResponseMapper;

        /**
         * Constructor-based dependency injection.
         */
        public TicketService(
                        TicketRepository ticketRepository,
                        AppUserRepository appUserRepository,
                        TicketCategoryRepository categoryRepository,
                        TicketPriorityRepository priorityRepository,
                        TicketStatusRepository statusRepository,
                        TicketHistoryRepository historyRepository,
                        TicketResponseMapper ticketResponseMapper) {

                this.ticketRepository = ticketRepository;
                this.appUserRepository = appUserRepository;
                this.categoryRepository = categoryRepository;
                this.priorityRepository = priorityRepository;
                this.statusRepository = statusRepository;
                this.historyRepository = historyRepository;
                this.ticketResponseMapper = ticketResponseMapper;
        }

        /**
         * Creates a new IT support ticket.
         *
         * @param request     validated ticket creation request
         * @param requesterId ID of the authenticated requester
         * @return created ticket response
         */
        @Transactional
        public TicketResponse createTicket(
                        TicketCreateRequest request,
                        UUID requesterId) {

                // 1. Find the requester.
                AppUser requester = appUserRepository.findById(requesterId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Requester not found: " + requesterId));

                // 2. Find and validate the category.
                TicketCategory category = categoryRepository
                                .findById(request.getCategoryId())
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Ticket category not found: "
                                                                + request.getCategoryId()));

                if (!Boolean.TRUE.equals(category.getActive())) {
                        throw new BusinessException(
                                        "Selected ticket category is inactive");
                }

                // 3. Find the priority.
                TicketPriority priority = priorityRepository
                                .findById(request.getPriorityId())
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Ticket priority not found: "
                                                                + request.getPriorityId()));

                // 4. Find the initial ticket status.
                TicketStatus initialStatus = statusRepository
                                .findByCode("NEW")
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Initial ticket status NEW is not configured"));

                // 5. Create the ticket entity.
                Ticket ticket = Ticket.create(
                                request.getTitle(),
                                request.getDescription(),
                                requester,
                                category,
                                priority,
                                initialStatus,
                                request.getDueAt());

                // 6. Save and immediately flush the ticket.
                // This executes the INSERT statement in PostgreSQL.
                // PostgreSQL generates the ticket number, and Hibernate
                // retrieves the generated value because of @Generated.
                Ticket savedTicket = ticketRepository.saveAndFlush(ticket);

                // 7. Record ticket creation in the audit history.
                TicketHistory history = TicketHistory.create(
                                savedTicket,
                                requester,
                                "CREATED",
                                null,
                                "Ticket created");

                historyRepository.save(history);

                // 8. Convert the saved entity into an API response.
                return ticketResponseMapper.toResponse(savedTicket);
        }

        /**
         * Retrieves a ticket using its UUID.
         *
         * @param ticketId unique ticket identifier
         * @return detailed ticket response
         */
        @Transactional(readOnly = true)
        public TicketResponse getTicketById(UUID ticketId) {

                // Find the ticket in the database.
                Ticket ticket = ticketRepository.findById(ticketId)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Ticket not found: " + ticketId));

                // Convert entity into response DTO.
                return ticketResponseMapper.toResponse(ticket);
        }

        /**
         * Retrieves tickets using pagination and sorting.
         *
         * @param pageable pagination and sorting configuration
         * @return paginated ticket summary responses
         */
        @Transactional(readOnly = true)
        public Page<TicketSummaryResponse> getTickets(Pageable pageable) {

                // Retrieve a page of tickets from the database.
                Page<Ticket> ticketPage = ticketRepository.findAll(pageable);

                // Convert each Ticket entity into a summary DTO.
                return ticketPage.map(ticketResponseMapper::toSummaryResponse);
        }
}

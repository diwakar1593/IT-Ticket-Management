
package com.itticket.service;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.response.TicketResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketCategory;
import com.itticket.entity.TicketHistory;
import com.itticket.entity.TicketPriority;
import com.itticket.entity.TicketStatus;
import com.itticket.enums.UserRole;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.TicketResponseMapper;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketCategoryRepository;
import com.itticket.repository.TicketHistoryRepository;
import com.itticket.repository.TicketPriorityRepository;
import com.itticket.repository.TicketRepository;
import com.itticket.repository.TicketStatusRepository;
import com.itticket.dto.response.TicketSummaryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.jpa.domain.Specification;
import org.mockito.ArgumentMatchers;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for TicketService.
 *
 * Repositories and mapper are mocked so these tests do not
 * require a running PostgreSQL database.
 */
@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

        @Mock
        private TicketRepository ticketRepository;

        @Mock
        private AppUserRepository appUserRepository;

        @Mock
        private TicketCategoryRepository categoryRepository;

        @Mock
        private TicketPriorityRepository priorityRepository;

        @Mock
        private TicketStatusRepository statusRepository;

        @Mock
        private TicketHistoryRepository historyRepository;

        @Mock
        private TicketResponseMapper ticketResponseMapper;

        @Mock
        private TicketAccessService accessService;

        @Mock
        private AppUser requester;

        @Mock
        private AppUser currentUser;

        @Mock
        private TicketCategory category;

        @Mock
        private TicketPriority priority;

        @Mock
        private TicketStatus initialStatus;

        @Mock
        private Ticket savedTicket;

        @InjectMocks
        private TicketService ticketService;

        private UUID requesterId;
        private UUID categoryId;
        private UUID priorityId;

        private TicketCreateRequest request;

        @BeforeEach
        void setUp() {

                requesterId = UUID.randomUUID();
                categoryId = UUID.randomUUID();
                priorityId = UUID.randomUUID();

                request = new TicketCreateRequest();

                request.setTitle("Unable to access email");
                request.setDescription(
                                "I am unable to access my corporate email account.");
                request.setCategoryId(categoryId);
                request.setPriorityId(priorityId);
        }

        /**
         * Prepares all dependencies for a valid ticket creation.
         */
        private void prepareValidDependencies() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.of(category));

                when(category.getActive()).thenReturn(true);

                when(priorityRepository.findById(priorityId))
                                .thenReturn(Optional.of(priority));

                when(statusRepository.findByCode("NEW"))
                                .thenReturn(Optional.of(initialStatus));

                when(ticketRepository.saveAndFlush(any(Ticket.class)))
                                .thenReturn(savedTicket);
        }

        private void mockAdminUser() {
                when(accessService.getCurrentUser()).thenReturn(currentUser);
                when(currentUser.getRole()).thenReturn(UserRole.ADMIN);
        }

        /**
         * Test 1:
         * Valid ticket creation should save the ticket and history.
         */
        @Test
        void shouldCreateTicketSuccessfully() {

                prepareValidDependencies();

                // Execute ticket creation.
                TicketResponse response = ticketService.createTicket(request, requesterId);

                // The mocked mapper returns null by default.
                assertNull(response);

                // Verify that the ticket was saved and flushed.
                verify(ticketRepository).saveAndFlush(any(Ticket.class));

                // Verify that ticket history was saved.
                verify(historyRepository, times(1))
                                .save(any(TicketHistory.class));

                // Verify that the saved ticket was passed to the response mapper.
                verify(ticketResponseMapper, times(1))
                                .toResponse(savedTicket);
        }

        /**
         * Test 2:
         * Missing requester should throw ResourceNotFoundException.
         */
        @Test
        void shouldThrowExceptionWhenRequesterNotFound() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> ticketService.createTicket(request, requesterId));

                verify(ticketRepository, never())
                                .save(any(Ticket.class));

                verify(historyRepository, never())
                                .save(any(TicketHistory.class));
        }

        /**
         * Test 3:
         * Missing category should throw ResourceNotFoundException.
         */
        @Test
        void shouldThrowExceptionWhenCategoryNotFound() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> ticketService.createTicket(request, requesterId));

                verify(ticketRepository, never())
                                .save(any(Ticket.class));
        }

        /**
         * Test 4:
         * Inactive category should throw BusinessException.
         */
        @Test
        void shouldThrowExceptionWhenCategoryIsInactive() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.of(category));

                when(category.getActive()).thenReturn(false);

                assertThrows(
                                BusinessException.class,
                                () -> ticketService.createTicket(request, requesterId));

                verify(ticketRepository, never())
                                .save(any(Ticket.class));
        }

        /**
         * Test 5:
         * Missing priority should throw ResourceNotFoundException.
         */
        @Test
        void shouldThrowExceptionWhenPriorityNotFound() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.of(category));

                when(category.getActive()).thenReturn(true);

                when(priorityRepository.findById(priorityId))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> ticketService.createTicket(request, requesterId));

                verify(ticketRepository, never())
                                .save(any(Ticket.class));
        }

        /**
         * Test 6:
         * Missing NEW status should throw ResourceNotFoundException.
         */
        @Test
        void shouldThrowExceptionWhenNewStatusNotFound() {

                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.of(category));

                when(category.getActive()).thenReturn(true);

                when(priorityRepository.findById(priorityId))
                                .thenReturn(Optional.of(priority));

                when(statusRepository.findByCode("NEW"))
                                .thenReturn(Optional.empty());

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> ticketService.createTicket(request, requesterId));

                verify(ticketRepository, never())
                                .save(any(Ticket.class));
        }

        /**
         * Test 7:
         * History persistence failure should propagate the exception.
         *
         * Note: Actual database rollback is verified separately
         * through a Spring integration test.
         */
        @Test
        void shouldPropagateExceptionWhenHistorySaveFails() {

                // Prepare dependencies required before ticket persistence.
                when(appUserRepository.findById(requesterId))
                                .thenReturn(Optional.of(requester));

                when(categoryRepository.findById(categoryId))
                                .thenReturn(Optional.of(category));

                when(category.getActive()).thenReturn(true);

                when(priorityRepository.findById(priorityId))
                                .thenReturn(Optional.of(priority));

                when(statusRepository.findByCode("NEW"))
                                .thenReturn(Optional.of(initialStatus));

                // Save the ticket successfully.
                when(ticketRepository.saveAndFlush(any(Ticket.class)))
                                .thenReturn(savedTicket);

                // Simulate history persistence failure.
                when(historyRepository.save(any(TicketHistory.class)))
                                .thenThrow(new RuntimeException("History save failed"));

                // Verify that the exception propagates.
                assertThrows(
                                RuntimeException.class,
                                () -> ticketService.createTicket(request, requesterId));

                // Ticket persistence happens before history persistence.
                verify(ticketRepository).saveAndFlush(any(Ticket.class));

                // Verify that history saving was attempted.
                verify(historyRepository, times(1))
                                .save(any(TicketHistory.class));

                // Mapper should not execute after history persistence fails.
                verify(ticketResponseMapper, never())
                                .toResponse(any(Ticket.class));
        }

        /**
         * Test 8:
         * Existing ticket should be returned successfully.
         */
        @Test
        void shouldRetrieveTicketSuccessfully() {

                UUID ticketId = UUID.randomUUID();

                when(accessService.getAccessibleTicket(ticketId))
                                .thenReturn(savedTicket);

                TicketResponse response = ticketService.getTicketById(ticketId);

                // Mapper is mocked and returns null by default.
                assertNull(response);

                verify(accessService, times(1))
                                .getAccessibleTicket(ticketId);

                verify(ticketResponseMapper, times(1))
                                .toResponse(savedTicket);
        }

        /**
         * Test 9:
         * Missing ticket should throw ResourceNotFoundException.
         */
        @Test
        void shouldThrowExceptionWhenTicketNotFound() {

                UUID ticketId = UUID.randomUUID();

                when(accessService.getAccessibleTicket(ticketId))
                                .thenThrow(new ResourceNotFoundException(
                                                "Ticket not found: " + ticketId));

                assertThrows(
                                ResourceNotFoundException.class,
                                () -> ticketService.getTicketById(ticketId));

                verify(accessService, times(1))
                                .getAccessibleTicket(ticketId);

                verify(ticketResponseMapper, never())
                                .toResponse(any(Ticket.class));
        }

        /**
         * Test 10:
         * Tickets should be returned as a paginated summary response.
         */
        @Test
        void shouldRetrieveTicketsWithPagination() {

                mockAdminUser();
                Pageable pageable = PageRequest.of(0, 10);

                List<Ticket> tickets = List.of(savedTicket);

                Page<Ticket> ticketPage = new PageImpl<>(
                                tickets,
                                pageable,
                                1);

                when(ticketRepository.findAll(
                                ArgumentMatchers.<Specification<Ticket>>any(),
                                eq(pageable))).thenReturn(ticketPage);

                Page<TicketSummaryResponse> response = ticketService.getTickets(pageable, null, null, null);

                assertNotNull(response);
                assertEquals(1, response.getTotalElements());
                assertEquals(1, response.getTotalPages());
                assertEquals(1, response.getContent().size());

                verify(ticketRepository, times(1)).findAll(
                                ArgumentMatchers.<Specification<Ticket>>any(),
                                eq(pageable));

                verify(ticketResponseMapper, times(1))
                                .toSummaryResponse(savedTicket);
        }

        /**
         * Test 11:
         * Empty database results should return an empty page.
         */
        @Test
        void shouldReturnEmptyPageWhenNoTicketsExist() {

                mockAdminUser();
                Pageable pageable = PageRequest.of(0, 10);

                Page<Ticket> emptyPage = new PageImpl<>(
                                List.of(),
                                pageable,
                                0);

                when(ticketRepository.findAll(
                                ArgumentMatchers.<Specification<Ticket>>any(),
                                eq(pageable))).thenReturn(emptyPage);

                Page<TicketSummaryResponse> response = ticketService.getTickets(pageable, null, null, null);

                assertNotNull(response);
                assertTrue(response.isEmpty());
                assertEquals(0, response.getTotalElements());

                verify(ticketRepository, times(1)).findAll(
                                ArgumentMatchers.<Specification<Ticket>>any(),
                                eq(pageable));

                verify(ticketResponseMapper, never())
                                .toSummaryResponse(any(Ticket.class));
        }
}

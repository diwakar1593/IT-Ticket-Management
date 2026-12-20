package com.itticket.controller;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.response.TicketResponse;
import com.itticket.entity.AppUser;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.service.TicketService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketControllerTest {

    @Mock
    private TicketService ticketService;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private Authentication authentication;

    @Mock
    private AppUser requester;

    @Mock
    private TicketResponse ticketResponse;

    private TicketController ticketController;

    private UUID requesterId;
    private UUID categoryId;
    private UUID priorityId;
    private UUID ticketId;

    @BeforeEach
    void setUp() {
        ticketController = new TicketController(
                ticketService,
                appUserRepository);

        requesterId = UUID.randomUUID();
        categoryId = UUID.randomUUID();
        priorityId = UUID.randomUUID();
        ticketId = UUID.randomUUID();
    }

    @Test
    void shouldCreateTicketForAuthenticatedUser() {

        // Arrange
        String email = "employee@test.com";

        TicketCreateRequest request = new TicketCreateRequest();

        request.setTitle("Laptop not working");
        request.setDescription("Laptop is not starting");
        request.setCategoryId(categoryId);
        request.setPriorityId(priorityId);
        request.setDueAt(null);

        when(authentication.getName()).thenReturn(email);
        when(appUserRepository.findByEmailIgnoreCase(email))
                .thenReturn(Optional.of(requester));
        when(requester.getId()).thenReturn(requesterId);

        when(ticketService.createTicket(request, requesterId))
                .thenReturn(ticketResponse);

        when(ticketResponse.id()).thenReturn(ticketId);

        // Act
        ResponseEntity<TicketResponse> response = ticketController.createTicket(request, authentication);

        // Assert
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertEquals(ticketResponse, response.getBody());
        assertEquals(
                "/api/v1/tickets/" + ticketId,
                response.getHeaders().getLocation().toString());

        verify(appUserRepository).findByEmailIgnoreCase(email);
        verify(ticketService).createTicket(request, requesterId);
    }

    @Test
    void shouldNotCreateTicketWhenAuthenticatedUserDoesNotExist() {

        // Arrange
        String email = "unknown@test.com";

        TicketCreateRequest request = new TicketCreateRequest();

        request.setTitle("Network issue");
        request.setDescription("Internet is not working");
        request.setCategoryId(categoryId);
        request.setPriorityId(priorityId);
        request.setDueAt(null);

        when(authentication.getName()).thenReturn(email);
        when(appUserRepository.findByEmailIgnoreCase(email))
                .thenReturn(Optional.empty());

        // Act and Assert
        assertThrows(
                ResourceNotFoundException.class,
                () -> ticketController.createTicket(request, authentication));

        // TicketService must not be called.
        verifyNoInteractions(ticketService);
    }
}

package com.itticket.service;

import com.itticket.entity.AppUser;
import com.itticket.entity.Department;
import com.itticket.entity.Ticket;
import com.itticket.enums.UserRole;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketRepository;
import org.springframework.security.access.AccessDeniedException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TicketAccessServiceTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private Ticket ticket;

    @Mock
    private AppUser currentUser;

    @Mock
    private AppUser requester;

    @Mock
    private AppUser assignedEngineer;

    @Mock
    private Department userDepartment;

    @Mock
    private Department requesterDepartment;

    @InjectMocks
    private TicketAccessService accessService;

    private UUID ticketId;
    private UUID userId;
    private UUID requesterId;
    private UUID departmentId;

    @BeforeEach
    void setUp() {
        ticketId = UUID.randomUUID();
        userId = UUID.randomUUID();
        requesterId = UUID.randomUUID();
        departmentId = UUID.randomUUID();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void authenticate() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(
                "user@example.com",
                null,
                AuthorityUtils.createAuthorityList("ROLE_USER")
            )
        );

        when(appUserRepository.findByEmailIgnoreCase("user@example.com"))
            .thenReturn(Optional.of(currentUser));
    }

    private void prepareTicketAccess() {
        authenticate();

        when(ticketRepository.findById(ticketId))
            .thenReturn(Optional.of(ticket));
    }

    private void setRole(UserRole role) {
        when(currentUser.getRole()).thenReturn(role);
    }

    @Test
    void shouldAllowAdminToAccessAnyTicket() {
        prepareTicketAccess();
        setRole(UserRole.ADMIN);

        assertSame(ticket, accessService.getAccessibleTicket(ticketId));
    }

    @Test
    void shouldAllowEmployeeToAccessOwnTicket() {
        prepareTicketAccess();
        setRole(UserRole.EMPLOYEE);

        when(currentUser.getId()).thenReturn(userId);
        when(ticket.getRequester()).thenReturn(requester);
        when(requester.getId()).thenReturn(userId);

        assertSame(ticket, accessService.getAccessibleTicket(ticketId));
    }

    @Test
    void shouldDenyEmployeeAccessToAnotherEmployeesTicket() {
        prepareTicketAccess();
        setRole(UserRole.EMPLOYEE);

        when(currentUser.getId()).thenReturn(userId);
        when(ticket.getRequester()).thenReturn(requester);
        when(requester.getId()).thenReturn(requesterId);

        assertThrows(
            AccessDeniedException.class,
            () -> accessService.getAccessibleTicket(ticketId)
        );
    }

    @Test
    void shouldAllowSupportEngineerToAccessAssignedTicket() {
        prepareTicketAccess();
        setRole(UserRole.SUPPORT_ENGINEER);

        when(currentUser.getId()).thenReturn(userId);
        when(ticket.getAssignedTo()).thenReturn(assignedEngineer);
        when(assignedEngineer.getId()).thenReturn(userId);

        assertSame(ticket, accessService.getAccessibleTicket(ticketId));
    }

    @Test
    void shouldDenySupportEngineerAccessToAnotherEngineersTicket() {
        prepareTicketAccess();
        setRole(UserRole.SUPPORT_ENGINEER);

        when(currentUser.getId()).thenReturn(userId);
        when(ticket.getAssignedTo()).thenReturn(assignedEngineer);
        when(assignedEngineer.getId()).thenReturn(requesterId);

        assertThrows(
            AccessDeniedException.class,
            () -> accessService.getAccessibleTicket(ticketId)
        );
    }

    @Test
    void shouldAllowManagerToAccessTicketFromSameDepartment() {
        prepareTicketAccess();
        setRole(UserRole.MANAGER);

        when(ticket.getRequester()).thenReturn(requester);
        when(requester.getDepartment()).thenReturn(requesterDepartment);
        when(currentUser.getDepartment()).thenReturn(userDepartment);

        when(requesterDepartment.getId()).thenReturn(departmentId);
        when(userDepartment.getId()).thenReturn(departmentId);

        assertSame(ticket, accessService.getAccessibleTicket(ticketId));
    }

    @Test
    void shouldDenyManagerAccessToAnotherDepartmentTicket() {
        prepareTicketAccess();
        setRole(UserRole.MANAGER);

        when(ticket.getRequester()).thenReturn(requester);
        when(requester.getDepartment()).thenReturn(requesterDepartment);
        when(currentUser.getDepartment()).thenReturn(userDepartment);

        when(requesterDepartment.getId()).thenReturn(departmentId);
        when(userDepartment.getId()).thenReturn(UUID.randomUUID());

        assertThrows(
            AccessDeniedException.class,
            () -> accessService.getAccessibleTicket(ticketId)
        );
    }

    @Test
    void shouldThrowExceptionWhenTicketDoesNotExist() {
        when(ticketRepository.findById(ticketId))
            .thenReturn(Optional.empty());

        assertThrows(
            ResourceNotFoundException.class,
            () -> accessService.getAccessibleTicket(ticketId)
        );

        verifyNoInteractions(appUserRepository);
    }

    @Test
    void shouldThrowExceptionWhenUserIsNotAuthenticated() {
        SecurityContextHolder.clearContext();

        assertThrows(
            AccessDeniedException.class,
            () -> accessService.getCurrentUser()
        );

        verifyNoInteractions(appUserRepository);
    }

    @Test
    void shouldRejectAnonymousAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(
            new AnonymousAuthenticationToken(
                "anonymous-key",
                "anonymousUser",
                AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")
            )
        );

        assertThrows(
            AccessDeniedException.class,
            () -> accessService.getCurrentUser()
        );

        verifyNoInteractions(appUserRepository);
    }

    @Test
    void shouldThrowExceptionWhenCurrentUserDoesNotExist() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(
                "user@example.com",
                null,
                AuthorityUtils.createAuthorityList("ROLE_USER")
            )
        );

        when(appUserRepository.findByEmailIgnoreCase("user@example.com"))
            .thenReturn(Optional.empty());

        assertThrows(
            ResourceNotFoundException.class,
            () -> accessService.getCurrentUser()
        );
    }

    @Test
    void shouldAllowAdminToViewInternalComments() {
        setRole(UserRole.ADMIN);

        assertTrue(accessService.canViewInternalComments(currentUser));
    }

    @Test
    void shouldAllowSupportEngineerToViewInternalComments() {
        setRole(UserRole.SUPPORT_ENGINEER);

        assertTrue(accessService.canViewInternalComments(currentUser));
    }

    @Test
    void shouldAllowManagerToViewInternalComments() {
        setRole(UserRole.MANAGER);

        assertTrue(accessService.canViewInternalComments(currentUser));
    }

    @Test
    void shouldDenyEmployeeAccessToInternalComments() {
        setRole(UserRole.EMPLOYEE);

        assertFalse(accessService.canViewInternalComments(currentUser));
        assertFalse(accessService.canCreateInternalComments(currentUser));
    }

    @Test
    void shouldAllowAdminToCreateInternalComments() {
        setRole(UserRole.ADMIN);

        assertTrue(accessService.canCreateInternalComments(currentUser));
    }
}

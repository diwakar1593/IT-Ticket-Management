package com.itticket.service;

import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.enums.UserRole;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;

import com.itticket.exception.ResourceNotFoundException;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.TicketRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class TicketAccessService {

    private final TicketRepository ticketRepository;
    private final AppUserRepository appUserRepository;

    public TicketAccessService(
            TicketRepository ticketRepository,
            AppUserRepository appUserRepository) {
        this.ticketRepository = ticketRepository;
        this.appUserRepository = appUserRepository;
    }

    public AppUser getCurrentUser() {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new AccessDeniedException(
                    "Authentication is required.");
        }

        return appUserRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Current user not found."));
    }

    public Ticket getAccessibleTicket(UUID ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));

        AppUser user = getCurrentUser();
        UserRole role = user.getRole();

        if (role == UserRole.ADMIN) {
            return ticket;
        }

        if (role == UserRole.EMPLOYEE) {
            if (ticket.getRequester() != null
                    && ticket.getRequester().getId().equals(user.getId())) {
                return ticket;
            }
        }

        if (role == UserRole.SUPPORT_ENGINEER) {
            if (ticket.getAssignedTo() != null
                    && ticket.getAssignedTo().getId().equals(user.getId())) {
                return ticket;
            }
        }

        if (role == UserRole.MANAGER) {
            if (ticket.getRequester() != null
                    && ticket.getRequester().getDepartment() != null
                    && user.getDepartment() != null
                    && ticket.getRequester().getDepartment().getId()
                            .equals(user.getDepartment().getId())) {
                return ticket;
            }
        }

        throw new AccessDeniedException(
                "You do not have permission to access this ticket.");
    }

    public boolean canViewInternalComments(AppUser user) {
        return user.getRole() == UserRole.ADMIN
                || user.getRole() == UserRole.MANAGER
                || user.getRole() == UserRole.SUPPORT_ENGINEER;
    }

    public boolean canCreateInternalComments(AppUser user) {
        return canViewInternalComments(user);
    }
}

package com.itticket.mapper;

import com.itticket.dto.response.TicketResponse;
import com.itticket.dto.response.TicketSummaryResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Ticket;
import com.itticket.entity.TicketCategory;
import com.itticket.entity.TicketPriority;
import com.itticket.entity.TicketStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for TicketResponseMapper.
 *
 * Verifies that Ticket entities are correctly converted
 * into detailed and summary response DTOs.
 */
class TicketResponseMapperTest {

    private TicketResponseMapper mapper;

    private Ticket ticket;
    private AppUser requester;
    private AppUser assignedTo;
    private TicketCategory category;
    private TicketStatus status;
    private TicketPriority priority;

    private UUID ticketId;
    private UUID requesterId;
    private UUID assignedToId;
    private UUID categoryId;
    private UUID statusId;
    private UUID priorityId;

    private OffsetDateTime now;

    @BeforeEach
    void setUp() {

        mapper = new TicketResponseMapper();

        // Mock entities to isolate mapper testing.
        ticket = mock(Ticket.class);
        requester = mock(AppUser.class);
        assignedTo = mock(AppUser.class);
        category = mock(TicketCategory.class);
        status = mock(TicketStatus.class);
        priority = mock(TicketPriority.class);

        // Generate test identifiers.
        ticketId = UUID.randomUUID();
        requesterId = UUID.randomUUID();
        assignedToId = UUID.randomUUID();
        categoryId = UUID.randomUUID();
        statusId = UUID.randomUUID();
        priorityId = UUID.randomUUID();

        now = OffsetDateTime.now();

        // Requester details.
        when(requester.getId()).thenReturn(requesterId);
        when(requester.getFullName()).thenReturn("Test Requester");

        // Assigned engineer details.
        when(assignedTo.getId()).thenReturn(assignedToId);
        when(assignedTo.getFullName()).thenReturn("Test Engineer");

        // Category details.
        when(category.getId()).thenReturn(categoryId);
        when(category.getName()).thenReturn("Hardware");

        // Status details.
        when(status.getId()).thenReturn(statusId);
        when(status.getCode()).thenReturn("NEW");
        when(status.getName()).thenReturn("New");

        // Priority details.
        when(priority.getId()).thenReturn(priorityId);
        when(priority.getCode()).thenReturn("HIGH");
        when(priority.getName()).thenReturn("High");

        // Ticket details.
        when(ticket.getId()).thenReturn(ticketId);
        when(ticket.getTicketNumber()).thenReturn(1001L);
        when(ticket.getTitle()).thenReturn("Laptop not working");
        when(ticket.getDescription()).thenReturn("Laptop is not starting");

        when(ticket.getRequester()).thenReturn(requester);
        when(ticket.getAssignedTo()).thenReturn(assignedTo);
        when(ticket.getCategory()).thenReturn(category);
        when(ticket.getStatus()).thenReturn(status);
        when(ticket.getPriority()).thenReturn(priority);

        when(ticket.getDueAt()).thenReturn(now.plusDays(2));
        when(ticket.getResolvedAt()).thenReturn(null);
        when(ticket.getClosedAt()).thenReturn(null);
        when(ticket.getCreatedAt()).thenReturn(now);
        when(ticket.getUpdatedAt()).thenReturn(now);
        when(ticket.getVersion()).thenReturn(0L);
    }

    @Test
    void shouldMapTicketToCompleteResponse() {

        // Act.
        TicketResponse response = mapper.toResponse(ticket);

        // Assert.
        assertNotNull(response);

        assertEquals(ticketId, response.id());
        assertEquals(1001L, response.ticketNumber());
        assertEquals("Laptop not working", response.title());
        assertEquals("Laptop is not starting", response.description());

        assertEquals(requesterId, response.requesterId());
        assertEquals("Test Requester", response.requesterName());

        assertEquals(assignedToId, response.assignedToId());
        assertEquals("Test Engineer", response.assignedToName());

        assertEquals(categoryId, response.categoryId());
        assertEquals("Hardware", response.categoryName());

        assertEquals(statusId, response.statusId());
        assertEquals("NEW", response.statusCode());
        assertEquals("New", response.statusName());

        assertEquals(priorityId, response.priorityId());
        assertEquals("HIGH", response.priorityCode());
        assertEquals("High", response.priorityName());

        assertEquals(now.plusDays(2), response.dueAt());
        assertNull(response.resolvedAt());
        assertNull(response.closedAt());

        assertEquals(now, response.createdAt());
        assertEquals(now, response.updatedAt());
        assertEquals(0L, response.version());
    }

    @Test
    void shouldMapTicketToSummaryResponse() {

        // Act.
        TicketSummaryResponse response =
                mapper.toSummaryResponse(ticket);

        // Assert.
        assertNotNull(response);

        assertEquals(ticketId, response.id());
        assertEquals(1001L, response.ticketNumber());
        assertEquals("Laptop not working", response.title());

        assertEquals("Test Requester", response.requesterName());
        assertEquals("Test Engineer", response.assignedToName());

        assertEquals("Hardware", response.categoryName());

        assertEquals("NEW", response.statusCode());
        assertEquals("New", response.statusName());

        assertEquals("HIGH", response.priorityCode());
        assertEquals("High", response.priorityName());

        assertEquals(now.plusDays(2), response.dueAt());
        assertEquals(now, response.createdAt());
        assertEquals(now, response.updatedAt());
    }

    @Test
    void shouldHandleTicketWithoutAssignedEngineer() {

        // Arrange.
        when(ticket.getAssignedTo()).thenReturn(null);

        // Act.
        TicketResponse response = mapper.toResponse(ticket);

        // Assert.
        assertNotNull(response);
        assertNull(response.assignedToId());
        assertNull(response.assignedToName());
    }

    @Test
    void shouldHandleUnassignedTicketInSummaryResponse() {

        // Arrange.
        when(ticket.getAssignedTo()).thenReturn(null);

        // Act.
        TicketSummaryResponse response =
                mapper.toSummaryResponse(ticket);

        // Assert.
        assertNotNull(response);
        assertNull(response.assignedToName());
    }
}

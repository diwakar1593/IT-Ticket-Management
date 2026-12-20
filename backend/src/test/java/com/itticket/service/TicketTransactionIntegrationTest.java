
package com.itticket.service;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.entity.TicketHistory;
import com.itticket.repository.TicketHistoryRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Integration test for ticket creation transaction rollback.
 *
 * Real PostgreSQL database and JPA repositories are used.
 * Only TicketHistoryRepository is mocked to simulate a failure.
 */
@SpringBootTest(properties = {
    "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
    "app.jwt.expiration-ms=900000",
    "app.jwt.issuer=it-ticket-management"
})
class TicketTransactionIntegrationTest {

    @Autowired
    private TicketService ticketService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @MockitoBean
    private TicketHistoryRepository ticketHistoryRepository;

    private TransactionTemplate transactionTemplate;

    private UUID requesterId;
    private UUID categoryId;
    private UUID priorityId;

    @BeforeEach
    void setUp() {

        transactionTemplate = new TransactionTemplate(transactionManager);

        requesterId = UUID.randomUUID();
        categoryId = UUID.randomUUID();

        // Insert an isolated test requester.
        jdbcTemplate.update("""
                INSERT INTO app_users (
                    id, employee_id, full_name,
                    email, password_hash, role, is_active
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                requesterId,
                "TEST-" + requesterId,
                "Rollback Test User",
                "rollback-" + requesterId + "@example.test",
                "test-password-hash",
                "EMPLOYEE",
                true
        );

        // Insert an isolated active category.
        jdbcTemplate.update("""
                INSERT INTO ticket_categories (
                    id, name, description, is_active
                )
                VALUES (?, ?, ?, ?)
                """,
                categoryId,
                "Rollback Test " + categoryId,
                "Category for transaction rollback testing",
                true
        );

        // Use an existing priority seeded by Flyway.
        priorityId = jdbcTemplate.queryForObject(
                """
                SELECT id
                FROM ticket_priorities
                WHERE code = 'HIGH'
                """,
                UUID.class
        );
    }

    @AfterEach
    void cleanUp() {

        // Remove only records created by this test.
        jdbcTemplate.update(
                "DELETE FROM tickets WHERE requester_id = ?",
                requesterId
        );

        jdbcTemplate.update(
                "DELETE FROM ticket_categories WHERE id = ?",
                categoryId
        );

        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id = ?",
                requesterId
        );
    }

    @Test
    void shouldRollbackTicketWhenHistorySaveFails() {

        // Arrange: create a request using the existing DTO.
        TicketCreateRequest request = new TicketCreateRequest();

        request.setTitle("Transaction rollback test");
        request.setDescription(
                "This ticket must not remain in the database."
        );
        request.setCategoryId(categoryId);
        request.setPriorityId(priorityId);

        // Confirm there are initially no tickets for this requester.
        Integer beforeCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM tickets
                WHERE requester_id = ?
                """,
                Integer.class,
                requesterId
        );

        assertEquals(0, beforeCount);

        // Simulate a database failure when saving ticket history.
        when(ticketHistoryRepository.save(any(TicketHistory.class)))
                .thenThrow(
                        new RuntimeException("Simulated history save failure")
                );

        // Act: execute service inside a real transaction.
        assertThrows(
                RuntimeException.class,
                () -> transactionTemplate.execute(transactionStatus ->
                        ticketService.createTicket(request, requesterId)
                )
        );

        // Assert: ticket insertion must have been rolled back.
        Integer afterCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM tickets
                WHERE requester_id = ?
                """,
                Integer.class,
                requesterId
        );

        assertEquals(
                0,
                afterCount,
                "Ticket must be rolled back when history save fails"
        );
    }
}

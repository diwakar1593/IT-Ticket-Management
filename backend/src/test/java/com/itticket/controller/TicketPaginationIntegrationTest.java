
package com.itticket.controller;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
})
class TicketPaginationIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private RestClient restClient;

    private UUID requesterId;
    private UUID categoryId;
    private UUID priorityId;

    private String email;
    private String password;

    @BeforeEach
    void setUp() {

        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();

        requesterId = UUID.randomUUID();
        categoryId = UUID.randomUUID();

        email = "ticket-page-" + requesterId + "@example.test";
        password = "TestPassword@123";

        // Create a test user.
        jdbcTemplate.update(
                """
                        INSERT INTO app_users (
                            id, employee_id, full_name, email,
                            password_hash, role, is_active
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                requesterId,
                "TEST-" + requesterId,
                "Ticket Pagination Test User",
                email,
                passwordEncoder.encode(password),
                "EMPLOYEE",
                true);

        // Create an active test category.
        jdbcTemplate.update(
                """
                        INSERT INTO ticket_categories (
                            id, name, description, is_active
                        )
                        VALUES (?, ?, ?, ?)
                        """,
                categoryId,
                "Pagination Test " + categoryId,
                "Category for pagination integration testing",
                true);

        // Retrieve the seeded HIGH priority.
        priorityId = jdbcTemplate.queryForObject(
                """
                        SELECT id
                        FROM ticket_priorities
                        WHERE code = 'HIGH'
                        """,
                UUID.class);

        assertNotNull(priorityId);
    }

    @AfterEach
    void cleanUp() {

        // Delete tickets created by this test user.
        jdbcTemplate.update(
                "DELETE FROM tickets WHERE requester_id = ?",
                requesterId);

        jdbcTemplate.update(
                "DELETE FROM ticket_categories WHERE id = ?",
                categoryId);

        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id = ?",
                requesterId);
    }

    private String loginAndGetToken() {

        Map loginResponse = restClient.post()
                .uri("/api/v1/auth/login")
                .body(Map.of(
                        "email", email,
                        "password", password))
                .retrieve()
                .body(Map.class);

        assertNotNull(loginResponse);

        String accessToken = (String) loginResponse.get("accessToken");

        assertNotNull(accessToken);
        assertFalse(accessToken.isBlank());

        return accessToken;
    }

    private void createTestTicket(String accessToken, int number) {

        Map<String, Object> request = Map.of(
                "title", "Pagination test ticket " + number,
                "description", "Testing paginated ticket listing.",
                "categoryId", categoryId.toString(),
                "priorityId", priorityId.toString());

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/tickets")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken)
                .body(request)
                .retrieve()
                .toEntity(Map.class);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
    }

    @Test
    void shouldReturnPaginatedTicketsSuccessfully() {

        // 1. Authenticate the test user.
        String accessToken = loginAndGetToken();

        // 2. Create three tickets for pagination testing.
        createTestTicket(accessToken, 1);
        createTestTicket(accessToken, 2);
        createTestTicket(accessToken, 3);

        // 3. Request the first page with two tickets per page.
        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/tickets?page=0&size=2&sort=createdAt,desc")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken)
                .retrieve()
                .toEntity(Map.class);

        // 4. Verify the HTTP response.
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());

        Map body = response.getBody();

        // 5. Verify the page content.
        Object contentObject = body.get("content");

        assertNotNull(contentObject, "Page content must be present");
        assertInstanceOf(List.class, contentObject);

        List<?> content = (List<?>) contentObject;

        // Requested page size is two.
        assertEquals(2, content.size());

        // 6. Verify pagination metadata.
        assertEquals(0, ((Number) body.get("number")).intValue());
        assertEquals(2, ((Number) body.get("size")).intValue());

        assertTrue(
                ((Number) body.get("totalElements")).longValue() >= 3,
                "Total elements must include the three created tickets");

        assertTrue(
                ((Number) body.get("totalPages")).intValue() >= 2,
                "At least two pages should exist");

        // 7. Verify that returned records contain ticket details.
        for (Object item : content) {

            assertInstanceOf(Map.class, item);

            Map ticket = (Map) item;

            assertNotNull(ticket.get("id"));
            assertNotNull(ticket.get("title"));
            assertNotNull(ticket.get("ticketNumber"));
        }
    }

    @Test
    void shouldRejectUnauthenticatedTicketListing() {

        // Request the ticket list without an Authorization header.
        assertThrows(
                HttpClientErrorException.Unauthorized.class,
                () -> restClient.get()
                        .uri("/api/v1/tickets?page=0&size=5")
                        .retrieve()
                        .toEntity(Map.class));
    }

}

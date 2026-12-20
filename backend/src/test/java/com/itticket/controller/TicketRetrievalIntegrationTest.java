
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

import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
    }
)
class TicketRetrievalIntegrationTest {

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

        email = "ticket-get-" + requesterId + "@example.test";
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
                "Ticket Retrieval Test User",
                email,
                passwordEncoder.encode(password),
                "EMPLOYEE",
                true
        );

        // Create an active ticket category.
        jdbcTemplate.update(
                """
                INSERT INTO ticket_categories (
                    id, name, description, is_active
                )
                VALUES (?, ?, ?, ?)
                """,
                categoryId,
                "Retrieval Test " + categoryId,
                "Category for ticket retrieval integration testing",
                true
        );

        // Use the seeded HIGH priority.
        priorityId = jdbcTemplate.queryForObject(
                """
                SELECT id
                FROM ticket_priorities
                WHERE code = 'HIGH'
                """,
                UUID.class
        );

        assertNotNull(priorityId);
    }

    @AfterEach
    void cleanUp() {

        // Remove tickets created by this test user.
        jdbcTemplate.update(
                "DELETE FROM tickets WHERE requester_id = ?",
                requesterId
        );

        // Remove the test category and user.
        jdbcTemplate.update(
                "DELETE FROM ticket_categories WHERE id = ?",
                categoryId
        );

        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id = ?",
                requesterId
        );
    }

    private String loginAndGetToken() {

        Map loginResponse = restClient.post()
                .uri("/api/v1/auth/login")
                .body(Map.of(
                        "email", email,
                        "password", password
                ))
                .retrieve()
                .body(Map.class);

        assertNotNull(loginResponse);

        String accessToken =
                (String) loginResponse.get("accessToken");

        assertNotNull(accessToken);
        assertFalse(accessToken.isBlank());

        return accessToken;
    }

    private UUID createTestTicket(String accessToken) {

        Map<String, Object> ticketRequest = Map.of(
                "title", "Test ticket for retrieval",
                "description", "Testing GET ticket by UUID.",
                "categoryId", categoryId.toString(),
                "priorityId", priorityId.toString()
        );

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/tickets")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken
                )
                .body(ticketRequest)
                .retrieve()
                .toEntity(Map.class);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());

        return UUID.fromString(
                response.getBody().get("id").toString()
        );
    }

    @Test
    void shouldRetrieveTicketByIdSuccessfully() {

        // 1. Authenticate the test user.
        String accessToken = loginAndGetToken();

        // 2. Create a ticket using the authenticated user.
        UUID ticketId = createTestTicket(accessToken);

        // 3. Retrieve the ticket using its UUID.
        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/tickets/{id}", ticketId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken
                )
                .retrieve()
                .toEntity(Map.class);

        // 4. Verify the HTTP response.
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());

        Map body = response.getBody();

        // 5. Verify the retrieved ticket details.
        assertEquals(ticketId.toString(), body.get("id").toString());

        assertEquals(
                "Test ticket for retrieval",
                body.get("title")
        );

        assertEquals(
                "Testing GET ticket by UUID.",
                body.get("description")
        );

        assertEquals(
                requesterId.toString(),
                body.get("requesterId").toString()
        );

        assertEquals("NEW", body.get("statusCode"));
        assertEquals("HIGH", body.get("priorityCode"));

        // PostgreSQL-generated ticket number must be present.
        assertNotNull(
                body.get("ticketNumber"),
                "Retrieved ticket must contain its generated ticket number"
        );
    }

    @Test
    void shouldReturnNotFoundForUnknownTicketId() {

        // Authenticate the test user.
        String accessToken = loginAndGetToken();

        // Generate a UUID that does not belong to an existing ticket.
        UUID unknownTicketId = UUID.randomUUID();

        // Request the non-existent ticket.
        assertThrows(
                HttpClientErrorException.NotFound.class,
                () -> restClient.get()
                        .uri("/api/v1/tickets/{id}", unknownTicketId)
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )
                        .retrieve()
                        .toEntity(Map.class)
        );
    }
}

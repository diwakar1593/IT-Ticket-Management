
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
class TicketCreationIntegrationTest {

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

        // Configure the HTTP client to call the running application.
        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();

        // Generate unique test data for isolation.
        requesterId = UUID.randomUUID();
        categoryId = UUID.randomUUID();

        email = "ticket-test-" + requesterId + "@example.test";
        password = "TestPassword@123";

        // Create a test employee with an encoded password.
        jdbcTemplate.update(
                """
                INSERT INTO app_users (
                    id,
                    employee_id,
                    full_name,
                    email,
                    password_hash,
                    role,
                    is_active
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                requesterId,
                "TEST-" + requesterId,
                "Ticket Integration Test User",
                email,
                passwordEncoder.encode(password),
                "EMPLOYEE",
                true
        );

        // Create an active ticket category.
        jdbcTemplate.update(
                """
                INSERT INTO ticket_categories (
                    id,
                    name,
                    description,
                    is_active
                )
                VALUES (?, ?, ?, ?)
                """,
                categoryId,
                "Integration Test " + categoryId,
                "Category for authenticated ticket creation testing",
                true
        );

        // Reuse the HIGH priority seeded by the Flyway migration.
        priorityId = jdbcTemplate.queryForObject(
                """
                SELECT id
                FROM ticket_priorities
                WHERE code = 'HIGH'
                """,
                UUID.class
        );

        assertNotNull(priorityId, "HIGH priority must exist in the database");
    }

    @AfterEach
    void cleanUp() {

        // Delete tickets created by this test before deleting the requester.
        jdbcTemplate.update(
                "DELETE FROM tickets WHERE requester_id = ?",
                requesterId
        );

        // Delete only the category created by this test.
        jdbcTemplate.update(
                "DELETE FROM ticket_categories WHERE id = ?",
                categoryId
        );

        // Delete only the test user.
        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id = ?",
                requesterId
        );
    }

    @Test
    void shouldCreateTicketUsingAuthenticatedJwtUser() {

        // ----------------------------------------------------
        // STEP 1: Log in and obtain the JWT access token.
        // ----------------------------------------------------

        Map loginResponse = restClient.post()
                .uri("/api/v1/auth/login")
                .body(Map.of(
                        "email", email,
                        "password", password
                ))
                .retrieve()
                .body(Map.class);

        assertNotNull(loginResponse, "Login response must not be null");

        String accessToken = (String) loginResponse.get("accessToken");

        assertNotNull(accessToken, "JWT access token must be returned");
        assertFalse(accessToken.isBlank(), "JWT token must not be blank");

        // ----------------------------------------------------
        // STEP 2: Prepare the ticket creation request.
        // ----------------------------------------------------

        Map<String, Object> ticketRequest = Map.of(
                "title", "Laptop is not working",
                "description", "The laptop does not start after pressing the power button.",
                "categoryId", categoryId.toString(),
                "priorityId", priorityId.toString()
        );

        // ----------------------------------------------------
        // STEP 3: Submit the request with the JWT token.
        // ----------------------------------------------------

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/tickets")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken
                )
                .body(ticketRequest)
                .retrieve()
                .toEntity(Map.class);

        // ----------------------------------------------------
        // STEP 4: Verify the HTTP response.
        // ----------------------------------------------------

        assertEquals(
                HttpStatus.CREATED,
                response.getStatusCode(),
                "Ticket creation must return HTTP 201 Created"
        );

        assertNotNull(response.getHeaders().getLocation(),
                "Response must contain a Location header");

        assertNotNull(response.getBody(),
                "Ticket response body must not be null");

        Map body = response.getBody();

        // ----------------------------------------------------
        // STEP 5: Verify the created ticket details.
        // ----------------------------------------------------

        assertNotNull(body.get("id"), "Ticket ID must be generated");
        assertNotNull(body.get("ticketNumber"),
                "Ticket number must be generated");

        assertEquals(
                "Laptop is not working",
                body.get("title")
        );

        assertEquals(
                "The laptop does not start after pressing the power button.",
                body.get("description")
        );

        // The requester must come from the authenticated JWT user.
        assertEquals(
                requesterId.toString(),
                body.get("requesterId").toString(),
                "Ticket requester must be the authenticated user"
        );

        assertEquals(
                categoryId.toString(),
                body.get("categoryId").toString()
        );

        assertEquals(
                priorityId.toString(),
                body.get("priorityId").toString()
        );

        assertEquals("NEW", body.get("statusCode"));
        assertEquals("HIGH", body.get("priorityCode"));

        // Verify that Location points to the newly created ticket.
        assertTrue(
                response.getHeaders().getLocation().toString()
                        .endsWith("/api/v1/tickets/" + body.get("id")),
                "Location header must identify the created ticket"
        );
    }
}

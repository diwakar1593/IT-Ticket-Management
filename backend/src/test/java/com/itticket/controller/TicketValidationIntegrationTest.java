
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
class TicketValidationIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private RestClient restClient;

    private UUID requesterId;
    private String email;
    private String password;

    private String accessToken;

    @BeforeEach
    void setUp() {

        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();

        requesterId = UUID.randomUUID();

        email = "ticket-validation-" + requesterId + "@example.test";
        password = "TestPassword@123";

        // Insert a test user.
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
                "Validation Test User",
                email,
                passwordEncoder.encode(password),
                "EMPLOYEE",
                true
        );

        // Authenticate the test user.
        Map loginResponse = restClient.post()
                .uri("/api/v1/auth/login")
                .body(Map.of(
                        "email", email,
                        "password", password
                ))
                .retrieve()
                .body(Map.class);

        assertNotNull(loginResponse);

        accessToken = (String) loginResponse.get("accessToken");

        assertNotNull(accessToken);
        assertFalse(accessToken.isBlank());
    }

    @AfterEach
    void cleanUp() {

        // Remove any tickets created by this test user.
        jdbcTemplate.update(
                "DELETE FROM tickets WHERE requester_id = ?",
                requesterId
        );

        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id = ?",
                requesterId
        );
    }

    private ResponseEntity<Map> postTicket(Map<String, Object> request) {

        return restClient.post()
                .uri("/api/v1/tickets")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + accessToken
                )
                .body(request)
                .retrieve()
                .toEntity(Map.class);
    }

    private Map getErrorResponse(
            HttpClientErrorException exception,
            HttpStatus expectedStatus) {

        assertEquals(expectedStatus, exception.getStatusCode());

        return exception.getResponseBodyAs(Map.class);
    }

    @Test
    void shouldRejectEmptyTicketTitle() {

        Map<String, Object> request = Map.of(
                "title", "",
                "description", "Testing empty title validation",
                "categoryId", UUID.randomUUID().toString(),
                "priorityId", UUID.randomUUID().toString()
        );

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> postTicket(request)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertEquals("Request validation failed", error.get("message"));
        assertTrue(((Map<?, ?>) error.get("validationErrors"))
                .containsKey("title"));
    }

    @Test
    void shouldRejectEmptyDescription() {

        Map<String, Object> request = Map.of(
                "title", "Test validation",
                "description", "",
                "categoryId", UUID.randomUUID().toString(),
                "priorityId", UUID.randomUUID().toString()
        );

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> postTicket(request)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertEquals("Request validation failed", error.get("message"));
        assertTrue(((Map<?, ?>) error.get("validationErrors"))
                .containsKey("description"));
    }

    @Test
    void shouldRejectMissingCategoryId() {

        Map<String, Object> request = Map.of(
                "title", "Missing category test",
                "description", "Testing missing category ID",
                "priorityId", UUID.randomUUID().toString()
        );

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> postTicket(request)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertTrue(((Map<?, ?>) error.get("validationErrors"))
                .containsKey("categoryId"));
    }

    @Test
    void shouldRejectMissingPriorityId() {

        Map<String, Object> request = Map.of(
                "title", "Missing priority test",
                "description", "Testing missing priority ID",
                "categoryId", UUID.randomUUID().toString()
        );

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> postTicket(request)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertTrue(((Map<?, ?>) error.get("validationErrors"))
                .containsKey("priorityId"));
    }

    @Test
    void shouldRejectInvalidTicketUuid() {

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> restClient.get()
                        .uri("/api/v1/tickets/invalid-uuid")
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )
                        .retrieve()
                        .toEntity(Map.class)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertTrue(
                error.get("message").toString()
                        .contains("Invalid value for parameter")
        );
    }

    @Test
    void shouldRejectNegativePageNumber() {

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> restClient.get()
                        .uri("/api/v1/tickets?page=-1&size=5")
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )
                        .retrieve()
                        .toEntity(Map.class)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertEquals(
                "Request parameter validation failed",
                error.get("message")
        );
    }

    @Test
    void shouldRejectPageSizeGreaterThanMaximum() {

        HttpClientErrorException exception = assertThrows(
                HttpClientErrorException.BadRequest.class,
                () -> restClient.get()
                        .uri("/api/v1/tickets?page=0&size=101")
                        .header(
                                HttpHeaders.AUTHORIZATION,
                                "Bearer " + accessToken
                        )
                        .retrieve()
                        .toEntity(Map.class)
        );

        Map error = getErrorResponse(exception, HttpStatus.BAD_REQUEST);

        assertEquals(
                "Request parameter validation failed",
                error.get("message")
        );
    }

    @Test
    void shouldReturnNotFoundForNonExistentTicket() {

        UUID unknownTicketId = UUID.randomUUID();

        HttpClientErrorException exception = assertThrows(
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

        Map error = getErrorResponse(exception, HttpStatus.NOT_FOUND);

        assertEquals(404, ((Number) error.get("status")).intValue());
        assertTrue(error.containsKey("message"));
    }
}

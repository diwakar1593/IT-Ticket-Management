
package com.itticket.controller;

import com.itticket.entity.AppUser;
import com.itticket.enums.UserRole;
import com.itticket.repository.AppUserRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
})
class AuthenticationControllerIntegrationTest {

    private static final String RAW_PASSWORD = "TestPassword!2026";

    @LocalServerPort
    private int port;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private RestClient restClient;

    private AppUser testUser;

    // Create a real database user before each test.
    @BeforeEach
    void setUp() {

        // Create a unique employee ID and email for test isolation.
        String uniqueId = UUID.randomUUID().toString();

        // Create the test user with an encoded password.
        testUser = new AppUser(
                "IT-TEST-" + uniqueId,
                "Login Integration Test",
                "login-" + uniqueId + "@example.com",
                passwordEncoder.encode(RAW_PASSWORD),
                UserRole.EMPLOYEE,
                null);

        // Save the user in the actual test database.
        testUser = appUserRepository.saveAndFlush(testUser);

        // Configure the REST client to call the running application.
        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();
    }

    // Delete only the user created by this test.
    @AfterEach
    void tearDown() {

        if (testUser != null && testUser.getId() != null) {
            appUserRepository.deleteById(testUser.getId());
        }
    }

    // Test 1: Valid credentials should return HTTP 200 and a JWT.
    @Test
    void shouldLoginSuccessfullyWithValidCredentials() {

        // Prepare the login request.
        Map<String, String> request = Map.of(
                "email", testUser.getEmail(),
                "password", RAW_PASSWORD);

        // Send POST request and receive the response as a Map.
        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .toEntity(Map.class);

        // Verify HTTP status.
        assertThat(response.getStatusCode())
                .isEqualTo(HttpStatus.OK);

        // Verify response body exists.
        assertThat(response.getBody()).isNotNull();

        Map<String, Object> body = response.getBody();

        // Verify JWT access token.
        assertThat(body.get("accessToken"))
                .isInstanceOf(String.class);

        String accessToken = (String) body.get("accessToken");

        assertThat(accessToken).isNotBlank();

        // Verify token type.
        assertThat(body.get("tokenType"))
                .isEqualTo("Bearer");

        // Verify token expiration (900 seconds = 15 minutes).
        assertThat(((Number) body.get("expiresIn")).longValue())
                .isEqualTo(900);

        // Extract authenticated user details.
        assertThat(body.get("user"))
                .isInstanceOf(Map.class);

        Map<?, ?> user = (Map<?, ?>) body.get("user");

        // Verify user email and role.
        assertThat(user.get("email"))
                .isEqualTo(testUser.getEmail());

        assertThat(user.get("role"))
                .isEqualTo("EMPLOYEE");

        // Verify password hash is never exposed.
        assertThat(body.containsKey("passwordHash"))
                .isFalse();

        assertThat(user.containsKey("passwordHash"))
                .isFalse();
    }

    // Test 2: Incorrect password should return HTTP 401.
    @Test
    void shouldRejectLoginWithInvalidPassword() {

        // Prepare login request with an incorrect password.
        Map<String, String> request = Map.of(
                "email", testUser.getEmail(),
                "password", "WrongPassword!2026");

        // RestClient.retrieve() throws an exception for HTTP 401.
        // Verify that the API rejects the invalid credentials.
        assertThatThrownBy(() -> restClient.post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .toEntity(Map.class))
                .isInstanceOf(HttpClientErrorException.Unauthorized.class);
    }
}

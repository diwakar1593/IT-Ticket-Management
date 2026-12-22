
package com.itticket.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.itticket.entity.AppUser;
import com.itticket.entity.Department;
import com.itticket.enums.UserRole;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.DepartmentRepository;
import com.itticket.security.JwtService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.client.RestClient;
import org.springframework.http.HttpRequest;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
})
class UserControllerIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private RestClient restClient;

    private String adminToken;
    private String employeeToken;

    private AppUser adminUser;
    private AppUser employeeUser;

    private Department testDepartment;

    @BeforeEach
    void setUp() {

        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();

        String suffix = UUID.randomUUID().toString();

        testDepartment = departmentRepository.save(
                new Department(
                        "User API Test " + suffix,
                        "Department used for user API integration tests"));

        adminUser = appUserRepository.save(
                new AppUser(
                        "ADM-" + suffix,
                        "User API Admin",
                        "admin-" + suffix + "@test.local",
                        passwordEncoder.encode("AdminPassword@2026"),
                        UserRole.ADMIN,
                        testDepartment));

        employeeUser = appUserRepository.save(
                new AppUser(
                        "EMP-" + suffix,
                        "User API Employee",
                        "employee-" + suffix + "@test.local",
                        passwordEncoder.encode("EmployeePassword@2026"),
                        UserRole.EMPLOYEE,
                        testDepartment));

        adminToken = jwtService.generateToken(adminUser);
        employeeToken = jwtService.generateToken(employeeUser);
    }

    // ---------------------------------------------------------
    // 1. Authentication tests
    // ---------------------------------------------------------

    @Test
    void getUsers_withoutAuthentication_returns401() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users")
                .exchange(this::toResponse);

        assertEquals(401, response.getStatusCode().value());
    }

    @Test
    void createUser_withoutAuthentication_returns401() {

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .body(validCreateRequest())
                .exchange(this::toResponse);

        assertEquals(401, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 2. Role-based authorization tests
    // ---------------------------------------------------------

    @Test
    void createUser_asEmployee_returns403() {

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .body(validCreateRequest())
                .exchange(this::toResponse);

        assertEquals(403, response.getStatusCode().value());
    }

    @Test
    void updateUser_asEmployee_returns403() {

        ResponseEntity<Map> response = restClient.put()
                .uri("/api/v1/users/{id}", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .body(validUpdateRequest())
                .exchange(this::toResponse);

        assertEquals(403, response.getStatusCode().value());
    }

    @Test
    void updateUserStatus_asEmployee_returns403() {

        ResponseEntity<Map> response = restClient.patch()
                .uri("/api/v1/users/{id}/status", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .body(Map.of("active", false))
                .exchange(this::toResponse);

        assertEquals(403, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 3. User creation tests
    // ---------------------------------------------------------

    @Test
    void createUser_asAdmin_returns201AndDoesNotExposePassword() {

        Map<String, Object> request = validCreateRequest();

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(request)
                .exchange(this::toResponse);

        assertEquals(201, response.getStatusCode().value());

        Map body = response.getBody();

        assertNotNull(body);
        assertNotNull(body.get("id"));

        assertEquals(request.get("fullName"), body.get("fullName"));
        assertEquals(request.get("email"), body.get("email"));
        assertEquals("SUPPORT_ENGINEER", body.get("role"));

        assertFalse(body.containsKey("password"));
        assertFalse(body.containsKey("passwordHash"));
        assertFalse(body.containsKey("password_hash"));
    }

    @Test
    void createUser_withDuplicateEmail_returns400() {

        Map<String, Object> request = validCreateRequest();
        request.put("email", adminUser.getEmail());

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(request)
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    @Test
    void createUser_withDuplicateEmployeeId_returns400() {

        Map<String, Object> request = validCreateRequest();
        request.put("employeeId", adminUser.getEmployeeId());

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(request)
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    @Test
    void createUser_withInvalidRequest_returns400() {

        Map<String, Object> request = Map.of(
                "employeeId", "INVALID-USER",
                "fullName", "",
                "email", "not-a-valid-email",
                "password", "short",
                "role", "EMPLOYEE");

        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(request)
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 4. Read user tests
    // ---------------------------------------------------------

    @Test
    void getUsers_asEmployee_returns200() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange(this::toResponse);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
    }

    @Test
    void getUserById_asEmployee_returns200() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users/{id}", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange(this::toResponse);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());

        assertEquals(
                employeeUser.getEmail(),
                response.getBody().get("email"));
    }

    @Test
    void getUserById_withUnknownId_returns404() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users/{id}", UUID.randomUUID())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange(this::toResponse);

        assertEquals(404, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 5. User update tests
    // ---------------------------------------------------------

    @Test
    void updateUser_asAdmin_returns200() {

        Map<String, Object> request = validUpdateRequest();

        ResponseEntity<Map> response = restClient.put()
                .uri("/api/v1/users/{id}", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(request)
                .exchange(this::toResponse);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());

        assertEquals(request.get("fullName"), response.getBody().get("fullName"));
        assertEquals(request.get("email"), response.getBody().get("email"));
    }

    @Test
    void updateUser_withUnknownId_returns404() {

        ResponseEntity<Map> response = restClient.put()
                .uri("/api/v1/users/{id}", UUID.randomUUID())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(validUpdateRequest())
                .exchange(this::toResponse);

        assertEquals(404, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 6. User status tests
    // ---------------------------------------------------------

    @Test
    void updateUserStatus_asAdmin_returns200() {

        ResponseEntity<Map> response = restClient.patch()
                .uri("/api/v1/users/{id}/status", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(Map.of("active", false))
                .exchange(this::toResponse);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());

        assertEquals(false, response.getBody().get("active"));
    }

    @Test
    void updateUserStatus_withMissingActiveField_returns400() {

        ResponseEntity<Map> response = restClient.patch()
                .uri("/api/v1/users/{id}/status", employeeUser.getId())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .body(Map.of())
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // 7. Pagination validation tests
    // ---------------------------------------------------------

    @Test
    void getUsers_withNegativePage_returns400() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users?page=-1&size=20")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    @Test
    void getUsers_withSizeAbove100_returns400() {

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/users?page=0&size=101")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange(this::toResponse);

        assertEquals(400, response.getStatusCode().value());
    }

    // ---------------------------------------------------------
    // Shared request helpers
    // ---------------------------------------------------------

    private Map<String, Object> validCreateRequest() {

        String suffix = UUID.randomUUID().toString();

        Map<String, Object> request = new HashMap<>();
        request.put("employeeId", "NEW-" + suffix);
        request.put("fullName", "New Test User");
        request.put("email", "new-" + suffix + "@test.local");
        request.put("password", "StrongPassword@2026");
        request.put("role", "SUPPORT_ENGINEER");
        request.put("departmentId", testDepartment.getId().toString());

        return request;
    }

    private Map<String, Object> validUpdateRequest() {

        String suffix = UUID.randomUUID().toString();

        Map<String, Object> request = new HashMap<>();
        request.put("employeeId", "UPDATED-" + suffix);
        request.put("fullName", "Updated Test User");
        request.put("email", "updated-" + suffix + "@test.local");
        request.put("role", "EMPLOYEE");
        request.put("departmentId", testDepartment.getId().toString());

        return request;
    }

    // ---------------------------------------------------------
    // Shared HTTP response handler
    // ---------------------------------------------------------

    @SuppressWarnings("rawtypes")
    private ResponseEntity<Map> toResponse(
            HttpRequest clientRequest,
            RestClient.RequestHeadersSpec.ConvertibleClientHttpResponse clientResponse) throws IOException {

        Map body = clientResponse.bodyTo(Map.class);

        return ResponseEntity
                .status(clientResponse.getStatusCode())
                .headers(clientResponse.getHeaders())
                .body(body);
    }
}

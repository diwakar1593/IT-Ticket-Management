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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
})
class DepartmentControllerIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private RestClient restClient;

    private UUID adminId;
    private UUID employeeId;
    private UUID createdDepartmentId;

    private String adminEmail;
    private String employeeEmail;

    private final String password = "TestPassword@123";

    @BeforeEach
    void setUp() {

        // Configure HTTP client.
        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();

        // Generate unique test user IDs.
        adminId = UUID.randomUUID();
        employeeId = UUID.randomUUID();

        adminEmail = "department-admin-" + adminId + "@example.test";
        employeeEmail = "department-employee-" + employeeId + "@example.test";

        // Create ADMIN test user.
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
                adminId,
                "ADMIN-" + adminId,
                "Department Admin Test",
                adminEmail,
                passwordEncoder.encode(password),
                "ADMIN",
                true);

        // Create EMPLOYEE test user.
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
                employeeId,
                "EMP-" + employeeId,
                "Department Employee Test",
                employeeEmail,
                passwordEncoder.encode(password),
                "EMPLOYEE",
                true);
    }

    @AfterEach
    void cleanUp() {

        if (createdDepartmentId != null) {
            jdbcTemplate.update(
                    "DELETE FROM departments WHERE id = ?",
                    createdDepartmentId);
        }

        // Remove test users created by this test.
        jdbcTemplate.update(
                "DELETE FROM app_users WHERE id IN (?, ?)",
                adminId,
                employeeId);
    }

    /**
     * Logs in a user and returns the JWT access token.
     */
    private String loginAndGetToken(String email) {

        Map response = restClient.post()
                .uri("/api/v1/auth/login")
                .body(Map.of(
                        "email", email,
                        "password", password))
                .retrieve()
                .body(Map.class);

        assertNotNull(response);

        String token = (String) response.get("accessToken");

        assertNotNull(token);
        assertFalse(token.isBlank());

        return token;
    }

    /**
     * Executes an HTTP request without throwing an exception
     * for 4xx or 5xx responses.
     */
    private ResponseEntity<Map> postDepartment(
            String token,
            Map<String, Object> requestBody) {

        return restClient.post()
                .uri("/api/v1/departments")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(requestBody)
                .exchange((request, response) -> ResponseEntity.status(response.getStatusCode())
                        .headers(response.getHeaders())
                        .body(response.bodyTo(Map.class)));
    }

    @Test
    void shouldAllowAdminToCreateDepartment() {

        // STEP 1: Login as ADMIN and obtain JWT.
        String adminToken = loginAndGetToken(adminEmail);

        // STEP 2: Prepare department request.
        Map<String, Object> departmentRequest = Map.of(
                "name", "Integration IT " + UUID.randomUUID(),
                "description", "Department created through integration testing");

        // STEP 3: Send POST request.
        ResponseEntity<Map> response = postDepartment(adminToken, departmentRequest);

        // STEP 4: Verify HTTP response.
        assertEquals(
                HttpStatus.CREATED,
                response.getStatusCode(),
                "ADMIN should be able to create a department");

        assertNotNull(response.getBody());

        // STEP 5: Verify department details.
        Map body = response.getBody();

        assertNotNull(body.get("id"));
        assertEquals(departmentRequest.get("name"), body.get("name"));
        assertEquals(
                departmentRequest.get("description"),
                body.get("description"));
        assertEquals(true, body.get("active"));

        // STEP 6: Verify department exists in database.
        UUID departmentId = UUID.fromString(body.get("id").toString());
        createdDepartmentId = departmentId;

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM departments WHERE id = ?",
                Integer.class,
                departmentId);

        assertEquals(1, count);
    }

    @Test
    void shouldForbidEmployeeFromCreatingDepartment() {

        // Authenticate as an EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        // Prepare a department creation request.
        Map<String, Object> departmentRequest = Map.of(
                "name", "Employee Department " + UUID.randomUUID(),
                "description", "This department should not be created");

        // Attempt to create a department using the EMPLOYEE token.
        ResponseEntity<Map> response = postDepartment(employeeToken, departmentRequest);

        // Only ADMIN users should be allowed to create departments.
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
    }

    @Test
    void shouldRejectUnauthenticatedDepartmentCreation() {

        // Prepare a valid department request without an authentication token.
        Map<String, Object> departmentRequest = Map.of(
                "name", "Unauthenticated Department " + UUID.randomUUID(),
                "description", "This request should be rejected");

        // Send the request without an Authorization header.
        ResponseEntity<Map> response = restClient.post()
                .uri("/api/v1/departments")
                .body(departmentRequest)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        // Unauthenticated requests should receive HTTP 401.
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void shouldRejectDuplicateDepartmentName() {

        // Authenticate as ADMIN.
        String adminToken = loginAndGetToken(adminEmail);

        // Generate a unique department name.
        String departmentName = "Duplicate Test " + UUID.randomUUID();

        Map<String, Object> departmentRequest = Map.of(
                "name", departmentName,
                "description", "Testing duplicate department validation");

        // Create the department for the first time.
        ResponseEntity<Map> firstResponse = postDepartment(adminToken, departmentRequest);

        assertEquals(HttpStatus.CREATED, firstResponse.getStatusCode());

        // Track the department for cleanup.
        assertNotNull(firstResponse.getBody());
        createdDepartmentId = UUID.fromString(firstResponse.getBody().get("id").toString());

        // Attempt to create another department with the same name.
        ResponseEntity<Map> secondResponse = postDepartment(adminToken, departmentRequest);

        // Duplicate department names should be rejected.
        assertEquals(HttpStatus.BAD_REQUEST, secondResponse.getStatusCode());
    }

    @Test
    void shouldRejectDepartmentCreationWithBlankName() {

        // Authenticate as ADMIN.
        String adminToken = loginAndGetToken(adminEmail);

        // Prepare a request with a blank department name.
        Map<String, Object> departmentRequest = Map.of(
                "name", "   ",
                "description", "Testing blank department name validation");

        // Attempt to create the department.
        ResponseEntity<Map> response = postDepartment(adminToken, departmentRequest);

        // @NotBlank validation should return HTTP 400.
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    private ResponseEntity<Map> getDepartments(String token, int page, int size) {

        return restClient.get()
                .uri("/api/v1/departments?page={page}&size={size}", page, size)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange((request, response) -> ResponseEntity.status(response.getStatusCode())
                        .headers(response.getHeaders())
                        .body(response.bodyTo(Map.class)));
    }

    @Test
    void shouldAllowAuthenticatedUserToGetAllDepartments() {

        // Authenticate as an EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        // Request the first page with 20 departments.
        ResponseEntity<Map> response = getDepartments(employeeToken, 0, 20);

        // Verify successful response.
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());

        // Verify pagination information is present.
        assertTrue(response.getBody().containsKey("content"));
        assertTrue(response.getBody().containsKey("totalElements"));
        assertTrue(response.getBody().containsKey("totalPages"));
        assertTrue(response.getBody().containsKey("number"));
        assertTrue(response.getBody().containsKey("size"));
    }

    private ResponseEntity<Map> getDepartmentById(String token, UUID departmentId) {

        return restClient.get()
                .uri("/api/v1/departments/{id}", departmentId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange((request, response) -> ResponseEntity.status(response.getStatusCode())
                        .headers(response.getHeaders())
                        .body(response.bodyTo(Map.class)));
    }

    @Test
    void shouldAllowAuthenticatedUserToGetDepartmentById() {

        // Authenticate as ADMIN to create a department.
        String adminToken = loginAndGetToken(adminEmail);

        String departmentName = "Get By ID Test " + UUID.randomUUID();

        Map<String, Object> departmentRequest = Map.of(
                "name", departmentName,
                "description", "Testing department retrieval by ID");

        // Create a department.
        ResponseEntity<Map> createResponse = postDepartment(adminToken, departmentRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        // Track the department for cleanup.
        createdDepartmentId = departmentId;

        // Authenticate as EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        // Retrieve the department using its ID.
        ResponseEntity<Map> getResponse = getDepartmentById(employeeToken, departmentId);

        // Verify the response.
        assertEquals(HttpStatus.OK, getResponse.getStatusCode());
        assertNotNull(getResponse.getBody());

        assertEquals(departmentId.toString(), getResponse.getBody().get("id"));
        assertEquals(departmentName, getResponse.getBody().get("name"));
        assertEquals(
                "Testing department retrieval by ID",
                getResponse.getBody().get("description"));
    }

    @Test
    void shouldRejectInvalidDepartmentIdFormat() {

        // Authenticate as EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        // Use an invalid UUID in the request URL.
        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/departments/not-a-valid-uuid")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        // Invalid UUID path variable should return HTTP 400.
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    private ResponseEntity<Map> putDepartment(
            String token,
            UUID departmentId,
            Map<String, Object> requestBody) {

        return restClient.put()
                .uri("/api/v1/departments/{id}", departmentId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(requestBody)
                .exchange((request, response) -> ResponseEntity.status(response.getStatusCode())
                        .headers(response.getHeaders())
                        .body(response.bodyTo(Map.class)));
    }

    @Test
    void shouldAllowAdminToUpdateDepartment() {

        String adminToken = loginAndGetToken(adminEmail);

        String originalName = "Update Test " + UUID.randomUUID();

        Map<String, Object> createRequest = Map.of(
                "name", originalName,
                "description", "Original department description");

        // Create a department first.
        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        // Prepare updated department details.
        String updatedName = "Updated Department " + UUID.randomUUID();

        Map<String, Object> updateRequest = Map.of(
                "name", updatedName,
                "description", "Updated department description");

        // Update the department.
        ResponseEntity<Map> updateResponse = putDepartment(adminToken, departmentId, updateRequest);

        assertEquals(HttpStatus.OK, updateResponse.getStatusCode());
        assertNotNull(updateResponse.getBody());

        assertEquals(updatedName, updateResponse.getBody().get("name"));
        assertEquals(
                "Updated department description",
                updateResponse.getBody().get("description"));

        // Verify the update was persisted in PostgreSQL.
        String databaseName = jdbcTemplate.queryForObject(
                "SELECT name FROM departments WHERE id = ?",
                String.class,
                departmentId);

        assertEquals(updatedName, databaseName);
    }

    @Test
    void shouldForbidEmployeeFromUpdatingDepartment() {

        // Authenticate as ADMIN to create a department.
        String adminToken = loginAndGetToken(adminEmail);

        String departmentName = "Employee Update Test " + UUID.randomUUID();

        Map<String, Object> createRequest = Map.of(
                "name", departmentName,
                "description", "Department for authorization testing");

        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        // Authenticate as EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        Map<String, Object> updateRequest = Map.of(
                "name", "Unauthorized Update " + UUID.randomUUID(),
                "description", "Employee should not update this department");

        // Attempt to update the department.
        ResponseEntity<Map> response = putDepartment(employeeToken, departmentId, updateRequest);

        // EMPLOYEE should receive 403 Forbidden.
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());

        // Verify that the original department name remains unchanged.
        String databaseName = jdbcTemplate.queryForObject(
                "SELECT name FROM departments WHERE id = ?",
                String.class,
                departmentId);

        assertEquals(departmentName, databaseName);
    }

    private ResponseEntity<Map> patchDepartmentStatus(
            String token,
            UUID departmentId,
            Map<String, Object> requestBody) {

        return restClient.patch()
                .uri("/api/v1/departments/{id}/status", departmentId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .body(requestBody)
                .exchange((request, response) -> ResponseEntity.status(response.getStatusCode())
                        .headers(response.getHeaders())
                        .body(response.bodyTo(Map.class)));
    }

    @Test
    void shouldAllowAdminToDeactivateAndActivateDepartment() {

        String adminToken = loginAndGetToken(adminEmail);

        // Create a department.
        Map<String, Object> createRequest = Map.of(
                "name", "Status Test " + UUID.randomUUID(),
                "description", "Testing department status changes");

        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        // Initially, the department should be active.
        assertEquals(true, createResponse.getBody().get("active"));

        // Deactivate the department.
        ResponseEntity<Map> deactivateResponse = patchDepartmentStatus(
                adminToken,
                departmentId,
                Map.of("active", false));

        assertEquals(HttpStatus.OK, deactivateResponse.getStatusCode());
        assertNotNull(deactivateResponse.getBody());
        assertEquals(false, deactivateResponse.getBody().get("active"));

        // Verify deactivation in PostgreSQL.
        Boolean inactiveStatus = jdbcTemplate.queryForObject(
                "SELECT is_active FROM departments WHERE id = ?",
                Boolean.class,
                departmentId);

        assertEquals(false, inactiveStatus);

        // Activate the department again.
        ResponseEntity<Map> activateResponse = patchDepartmentStatus(
                adminToken,
                departmentId,
                Map.of("active", true));

        assertEquals(HttpStatus.OK, activateResponse.getStatusCode());
        assertNotNull(activateResponse.getBody());
        assertEquals(true, activateResponse.getBody().get("active"));

        // Verify activation in PostgreSQL.
        Boolean activeStatus = jdbcTemplate.queryForObject(
                "SELECT is_active FROM departments WHERE id = ?",
                Boolean.class,
                departmentId);

        assertEquals(true, activeStatus);
    }

    @Test
    void shouldForbidEmployeeFromChangingDepartmentStatus() {

        // Authenticate as ADMIN and create a department.
        String adminToken = loginAndGetToken(adminEmail);

        Map<String, Object> createRequest = Map.of(
                "name", "Employee Status Test " + UUID.randomUUID(),
                "description", "Testing status authorization");

        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        // Authenticate as EMPLOYEE.
        String employeeToken = loginAndGetToken(employeeEmail);

        // Attempt to deactivate the department.
        ResponseEntity<Map> response = patchDepartmentStatus(
                employeeToken,
                departmentId,
                Map.of("active", false));

        // EMPLOYEE should receive 403 Forbidden.
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());

        // Verify that the department remains active.
        Boolean activeStatus = jdbcTemplate.queryForObject(
                "SELECT is_active FROM departments WHERE id = ?",
                Boolean.class,
                departmentId);

        assertEquals(true, activeStatus);
    }

    @Test
    void shouldRejectDepartmentStatusRequestWithMissingActiveField() {

        // Authenticate as ADMIN.
        String adminToken = loginAndGetToken(adminEmail);

        // Create a department.
        Map<String, Object> createRequest = Map.of(
                "name", "Invalid Status Test " + UUID.randomUUID(),
                "description", "Testing invalid status request");

        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        // Send an empty JSON object without the required active field.
        ResponseEntity<Map> response = patchDepartmentStatus(
                adminToken,
                departmentId,
                Map.of());

        // @NotNull validation should return HTTP 400.
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());

        // Verify that the department remains active.
        Boolean activeStatus = jdbcTemplate.queryForObject(
                "SELECT is_active FROM departments WHERE id = ?",
                Boolean.class,
                departmentId);

        assertEquals(true, activeStatus);
    }

    @Test
    void shouldRejectUnauthenticatedDepartmentListRequest() {

        // Request the department list without an authentication token.
        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/departments?page=0&size=20")
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        // Unauthenticated requests should receive HTTP 401.
        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void shouldRejectUnauthenticatedDepartmentByIdRequest() {

        UUID departmentId = UUID.randomUUID();

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/departments/{id}", departmentId)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void shouldReturnNotFoundForNonexistentDepartment() {

        String employeeToken = loginAndGetToken(employeeEmail);
        UUID departmentId = UUID.randomUUID();

        ResponseEntity<Map> response = getDepartmentById(employeeToken, departmentId);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
    }

    @Test
    void shouldRejectUnauthenticatedDepartmentUpdate() {

        UUID departmentId = UUID.randomUUID();

        Map<String, Object> updateRequest = Map.of(
                "name", "Unauthorized Update",
                "description", "Unauthenticated update test");

        ResponseEntity<Map> response = restClient.put()
                .uri("/api/v1/departments/{id}", departmentId)
                .body(updateRequest)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void shouldReturnNotFoundWhenUpdatingNonexistentDepartment() {

        String adminToken = loginAndGetToken(adminEmail);

        Map<String, Object> updateRequest = Map.of(
                "name", "Nonexistent Department",
                "description", "Testing missing department");

        ResponseEntity<Map> response = putDepartment(adminToken, UUID.randomUUID(), updateRequest);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
    }

    @Test
    void shouldRejectDepartmentUpdateWithBlankName() {

        String adminToken = loginAndGetToken(adminEmail);

        Map<String, Object> createRequest = Map.of(
                "name", "Blank Update Test " + UUID.randomUUID(),
                "description", "Testing blank update name");

        ResponseEntity<Map> createResponse = postDepartment(adminToken, createRequest);

        assertEquals(HttpStatus.CREATED, createResponse.getStatusCode());
        assertNotNull(createResponse.getBody());

        UUID departmentId = UUID.fromString(createResponse.getBody().get("id").toString());

        createdDepartmentId = departmentId;

        Map<String, Object> updateRequest = Map.of(
                "name", "   ",
                "description", "Updated description");

        ResponseEntity<Map> response = putDepartment(adminToken, departmentId, updateRequest);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void shouldRejectUnauthenticatedDepartmentStatusUpdate() {

        UUID departmentId = UUID.randomUUID();

        ResponseEntity<Map> response = restClient.patch()
                .uri("/api/v1/departments/{id}/status", departmentId)
                .body(Map.of("active", false))
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }

    @Test
    void shouldReturnNotFoundWhenUpdatingStatusOfNonexistentDepartment() {

        String adminToken = loginAndGetToken(adminEmail);

        ResponseEntity<Map> response = patchDepartmentStatus(
                adminToken,
                UUID.randomUUID(),
                Map.of("active", false));

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
    }

    @Test
    void shouldRejectNegativePageNumber() {

        String employeeToken = loginAndGetToken(employeeEmail);

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/departments?page=-1&size=20")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void shouldRejectInvalidDepartmentPageSize() {

        String employeeToken = loginAndGetToken(employeeEmail);

        ResponseEntity<Map> response = restClient.get()
                .uri("/api/v1/departments?page=0&size=101")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + employeeToken)
                .exchange((request, clientResponse) -> ResponseEntity.status(clientResponse.getStatusCode())
                        .headers(clientResponse.getHeaders())
                        .body(clientResponse.bodyTo(Map.class)));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

}

package com.itticket.dto;

import com.itticket.dto.request.TicketCreateRequest;
import com.itticket.dto.request.TicketUpdateRequest;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for Ticket DTO Bean Validation.
 *
 * Tests validation rules for:
 * 1. TicketCreateRequest
 * 2. TicketUpdateRequest
 *
 * These tests do not require a database connection.
 */
class TicketDtoValidationTest {

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    /**
     * Initialize the Jakarta Bean Validation provider
     * before running the tests.
     */
    @BeforeAll
    static void setUp() {
        validatorFactory =
                Validation.buildDefaultValidatorFactory();

        validator = validatorFactory.getValidator();
    }

    /**
     * Release validation resources after all tests.
     */
    @AfterAll
    static void tearDown() {
        if (validatorFactory != null) {
            validatorFactory.close();
        }
    }

    // --------------------------------------------------
    // TicketCreateRequest tests
    // --------------------------------------------------

    @Test
    void shouldRejectBlankTicketTitle() {

        TicketCreateRequest request = validCreateRequest();
        request.setTitle("   ");

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("title")
                ),
                "Blank ticket title should be rejected"
        );
    }

    @Test
    void shouldRejectBlankTicketDescription() {

        TicketCreateRequest request = validCreateRequest();
        request.setDescription("   ");

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("description")
                ),
                "Blank ticket description should be rejected"
        );
    }

    @Test
    void shouldRejectMissingCategoryId() {

        TicketCreateRequest request = validCreateRequest();
        request.setCategoryId(null);

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("categoryId")
                ),
                "Missing category ID should be rejected"
        );
    }

    @Test
    void shouldRejectMissingPriorityId() {

        TicketCreateRequest request = validCreateRequest();
        request.setPriorityId(null);

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("priorityId")
                ),
                "Missing priority ID should be rejected"
        );
    }

    @Test
    void shouldRejectTitleExceeding200Characters() {

        TicketCreateRequest request = validCreateRequest();
        request.setTitle("A".repeat(201));

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("title")
                ),
                "Title exceeding 200 characters should be rejected"
        );
    }

    @Test
    void shouldRejectDescriptionExceeding10000Characters() {

        TicketCreateRequest request = validCreateRequest();
        request.setDescription("A".repeat(10001));

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("description")
                ),
                "Description exceeding 10000 characters should be rejected"
        );
    }

    @Test
    void shouldAcceptValidTicketCreateRequest() {

        TicketCreateRequest request = validCreateRequest();

        Set<ConstraintViolation<TicketCreateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.isEmpty(),
                "Valid ticket creation request should have no violations"
        );
    }

    // --------------------------------------------------
    // TicketUpdateRequest tests
    // --------------------------------------------------

    @Test
    void shouldRejectBlankUpdateTitle() {

        TicketUpdateRequest request = validUpdateRequest();
        request.setTitle(" ");

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("title")
                ),
                "Blank update title should be rejected"
        );
    }

    @Test
    void shouldRejectBlankUpdateDescription() {

        TicketUpdateRequest request = validUpdateRequest();
        request.setDescription(" ");

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("description")
                ),
                "Blank update description should be rejected"
        );
    }

    @Test
    void shouldRejectMissingUpdateCategoryId() {

        TicketUpdateRequest request = validUpdateRequest();
        request.setCategoryId(null);

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("categoryId")
                ),
                "Missing update category ID should be rejected"
        );
    }

    @Test
    void shouldRejectMissingUpdatePriorityId() {

        TicketUpdateRequest request = validUpdateRequest();
        request.setPriorityId(null);

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("priorityId")
                ),
                "Missing update priority ID should be rejected"
        );
    }

    @Test
    void shouldRejectUpdateTitleExceeding200Characters() {

        TicketUpdateRequest request = validUpdateRequest();
        request.setTitle("A".repeat(201));

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.stream().anyMatch(
                        violation ->
                                violation.getPropertyPath()
                                        .toString().equals("title")
                ),
                "Update title exceeding 200 characters should be rejected"
        );
    }

    @Test
    void shouldAcceptValidTicketUpdateRequest() {

        TicketUpdateRequest request = validUpdateRequest();

        Set<ConstraintViolation<TicketUpdateRequest>> violations =
                validator.validate(request);

        assertTrue(
                violations.isEmpty(),
                "Valid ticket update request should have no violations"
        );
    }

    // --------------------------------------------------
    // Test data helper methods
    // --------------------------------------------------

    /**
     * Creates a valid ticket creation request.
     */
    private TicketCreateRequest validCreateRequest() {

        TicketCreateRequest request = new TicketCreateRequest();

        request.setTitle("Unable to connect to VPN");

        request.setDescription(
                "VPN connection fails when connecting from office."
        );

        request.setCategoryId(UUID.randomUUID());
        request.setPriorityId(UUID.randomUUID());

        return request;
    }

    /**
     * Creates a valid ticket update request.
     */
    private TicketUpdateRequest validUpdateRequest() {

        TicketUpdateRequest request = new TicketUpdateRequest();

        request.setTitle("VPN connection issue");

        request.setDescription(
                "VPN disconnects frequently."
        );

        request.setCategoryId(UUID.randomUUID());
        request.setPriorityId(UUID.randomUUID());

        return request;
    }
}


package com.itticket.controller;

import com.itticket.dto.request.DepartmentCreateRequest;
import com.itticket.dto.request.DepartmentStatusRequest;
import com.itticket.dto.request.DepartmentUpdateRequest;
import com.itticket.dto.response.DepartmentResponse;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.service.DepartmentService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;

/**
 * Unit tests for DepartmentController.
 *
 * Tests department creation endpoint behavior.
 */
@ExtendWith(MockitoExtension.class)
class DepartmentControllerTest {

        @Mock
        private DepartmentService departmentService;

        private DepartmentController departmentController;

        @BeforeEach
        void setUp() {
                // Create controller using the mocked service.
                departmentController = new DepartmentController(departmentService);
        }

        @Test
        void shouldCreateDepartmentAndReturn201Created() {

                // Arrange
                DepartmentCreateRequest request = new DepartmentCreateRequest();

                request.setName("IT Support");
                request.setDescription("Handles IT support requests");

                DepartmentResponse expectedResponse = new DepartmentResponse(
                                UUID.randomUUID(),
                                "IT Support",
                                "Handles IT support requests",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.createDepartment(request))
                                .thenReturn(expectedResponse);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.createDepartment(request);

                // Assert
                assertEquals(HttpStatus.CREATED, response.getStatusCode());

                assertNotNull(response.getBody());

                assertEquals(
                                expectedResponse.id(),
                                response.getBody().id());

                assertEquals(
                                "IT Support",
                                response.getBody().name());

                assertEquals(
                                "Handles IT support requests",
                                response.getBody().description());

                assertTrue(response.getBody().active());

                // Verify service invocation.
                verify(departmentService).createDepartment(request);
        }

        @Test
        void shouldReturnDepartmentResponseFromService() {

                // Arrange
                DepartmentCreateRequest request = new DepartmentCreateRequest();

                request.setName("Finance");
                request.setDescription("Finance department");

                DepartmentResponse expectedResponse = new DepartmentResponse(
                                UUID.randomUUID(),
                                "Finance",
                                "Finance department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.createDepartment(request))
                                .thenReturn(expectedResponse);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.createDepartment(request);

                // Assert
                assertNotNull(response.getBody());
                assertSame(expectedResponse, response.getBody());

                verify(departmentService, times(1))
                                .createDepartment(request);
        }

        @Test
        void shouldGetAllDepartmentsSuccessfully() {

                // Arrange
                DepartmentResponse department1 = new DepartmentResponse(
                                UUID.randomUUID(),
                                "Finance",
                                "Finance department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                DepartmentResponse department2 = new DepartmentResponse(
                                UUID.randomUUID(),
                                "IT Support",
                                "IT support department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                Pageable pageable = PageRequest.of(
                                0,
                                10,
                                Sort.by(Sort.Direction.ASC, "name"));

                Page<DepartmentResponse> departmentPage = new PageImpl<>(
                                List.of(department1, department2),
                                pageable,
                                2);

                when(departmentService.getAllDepartments(any(Pageable.class)))
                                .thenReturn(departmentPage);

                // Act
                ResponseEntity<Page<DepartmentResponse>> response = departmentController.getAllDepartments(0, 10);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());
                assertNotNull(response.getBody());
                assertEquals(2, response.getBody().getTotalElements());
                assertEquals(2, response.getBody().getContent().size());

                verify(departmentService).getAllDepartments(pageable);
        }

        @Test
        void shouldUseDefaultPaginationValues() {

                // Arrange
                Pageable expectedPageable = PageRequest.of(
                                0,
                                20,
                                Sort.by(Sort.Direction.ASC, "name"));

                when(departmentService.getAllDepartments(expectedPageable))
                                .thenReturn(new PageImpl<>(List.of()));

                // Act
                ResponseEntity<Page<DepartmentResponse>> response = departmentController.getAllDepartments(0, 20);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());

                verify(departmentService).getAllDepartments(expectedPageable);
        }

        @Test
        void shouldThrowExceptionWhenPageNumberIsNegative() {

                ResponseStatusException exception = assertThrows(
                                ResponseStatusException.class,
                                () -> departmentController.getAllDepartments(-1, 20));

                assertEquals(
                                HttpStatus.BAD_REQUEST,
                                HttpStatus.valueOf(exception.getStatusCode().value()));
        }

        @Test
        void shouldThrowExceptionWhenPageSizeIsInvalid() {

                ResponseStatusException exception = assertThrows(
                                ResponseStatusException.class,
                                () -> departmentController.getAllDepartments(0, 101));

                assertEquals(
                                HttpStatus.BAD_REQUEST,
                                HttpStatus.valueOf(exception.getStatusCode().value()));
        }

        @Test
        void shouldGetDepartmentByIdSuccessfully() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentResponse expected = new DepartmentResponse(
                                id,
                                "IT Support",
                                "IT support department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.getDepartmentById(id))
                                .thenReturn(expected);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.getDepartmentById(id);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());
                assertNotNull(response.getBody());
                assertEquals(id, response.getBody().id());
                assertEquals("IT Support", response.getBody().name());

                verify(departmentService).getDepartmentById(id);
        }

        @Test
        void shouldPropagateNotFoundWhenDepartmentDoesNotExist() {
                // Arrange
                UUID id = UUID.randomUUID();

                when(departmentService.getDepartmentById(id))
                                .thenThrow(new ResourceNotFoundException(
                                                "Department not found with id: " + id));

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentController.getDepartmentById(id));

                verify(departmentService).getDepartmentById(id);
        }

        @Test
        void shouldUpdateDepartmentSuccessfully() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();
                request.setName("Technology");
                request.setDescription("Technology and IT department");

                DepartmentResponse expected = new DepartmentResponse(
                                id,
                                "Technology",
                                "Technology and IT department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.updateDepartment(id, request))
                                .thenReturn(expected);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.updateDepartment(id, request);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());
                assertNotNull(response.getBody());
                assertEquals(id, response.getBody().id());
                assertEquals("Technology", response.getBody().name());

                verify(departmentService).updateDepartment(id, request);
        }

        @Test
        void shouldPropagateNotFoundWhenUpdatingNonExistingDepartment() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();
                request.setName("Technology");
                request.setDescription("Technology department");

                when(departmentService.updateDepartment(id, request))
                                .thenThrow(new ResourceNotFoundException(
                                                "Department not found with id: " + id));

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentController.updateDepartment(id, request));

                verify(departmentService).updateDepartment(id, request);
        }

        @Test
        void shouldActivateDepartmentSuccessfully() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentStatusRequest request = new DepartmentStatusRequest();
                request.setActive(true);

                DepartmentResponse expected = new DepartmentResponse(
                                id,
                                "IT Support",
                                "IT support department",
                                true,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.updateDepartmentStatus(id, request))
                                .thenReturn(expected);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.updateDepartmentStatus(id, request);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());
                assertNotNull(response.getBody());
                assertTrue(response.getBody().active());

                verify(departmentService).updateDepartmentStatus(id, request);
        }

        @Test
        void shouldDeactivateDepartmentSuccessfully() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentStatusRequest request = new DepartmentStatusRequest();
                request.setActive(false);

                DepartmentResponse expected = new DepartmentResponse(
                                id,
                                "IT Support",
                                "IT support department",
                                false,
                                OffsetDateTime.now(),
                                OffsetDateTime.now());

                when(departmentService.updateDepartmentStatus(id, request))
                                .thenReturn(expected);

                // Act
                ResponseEntity<DepartmentResponse> response = departmentController.updateDepartmentStatus(id, request);

                // Assert
                assertEquals(HttpStatus.OK, response.getStatusCode());
                assertNotNull(response.getBody());
                assertFalse(response.getBody().active());

                verify(departmentService).updateDepartmentStatus(id, request);
        }

        @Test
        void shouldPropagateNotFoundWhenUpdatingStatusOfNonExistingDepartment() {
                // Arrange
                UUID id = UUID.randomUUID();

                DepartmentStatusRequest request = new DepartmentStatusRequest();
                request.setActive(false);

                when(departmentService.updateDepartmentStatus(id, request))
                                .thenThrow(new ResourceNotFoundException(
                                                "Department not found with id: " + id));

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentController.updateDepartmentStatus(id, request));

                verify(departmentService).updateDepartmentStatus(id, request);
        }

}

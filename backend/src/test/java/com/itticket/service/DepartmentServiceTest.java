
package com.itticket.service;

import com.itticket.dto.request.DepartmentCreateRequest;
import com.itticket.dto.request.DepartmentStatusRequest;
import com.itticket.dto.response.DepartmentResponse;
import com.itticket.dto.request.DepartmentUpdateRequest;
import com.itticket.entity.Department;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.DepartmentMapper;
import com.itticket.repository.DepartmentRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Unit tests for DepartmentService.
 *
 * Tests department creation and duplicate-name validation.
 */
@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

        @Mock
        private DepartmentRepository departmentRepository;

        private DepartmentMapper departmentMapper;

        private DepartmentService departmentService;

        @BeforeEach
        void setUp() {
                departmentMapper = new DepartmentMapper();

                departmentService = new DepartmentService(
                                departmentRepository,
                                departmentMapper);
        }

        @Test
        void shouldCreateDepartmentSuccessfully() {

                // Arrange
                DepartmentCreateRequest request = new DepartmentCreateRequest();

                request.setName("IT Support");
                request.setDescription("Handles IT support requests");

                // No department with this name exists.
                when(departmentRepository.existsByNameIgnoreCase("IT Support"))
                                .thenReturn(false);

                // Return the same entity that is passed to save().
                when(departmentRepository.saveAndFlush(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.createDepartment(request);

                // Assert
                assertNotNull(response);
                assertEquals("IT Support", response.name());
                assertEquals(
                                "Handles IT support requests",
                                response.description());

                // Verify repository interactions.
                verify(departmentRepository)
                                .existsByNameIgnoreCase("IT Support");

                verify(departmentRepository)
                                .saveAndFlush(any(Department.class));
        }

        @Test
        void shouldThrowExceptionWhenDepartmentAlreadyExists() {

                // Arrange
                DepartmentCreateRequest request = new DepartmentCreateRequest();

                request.setName("IT Support");
                request.setDescription("Duplicate department");

                // Simulate an existing department.
                when(departmentRepository.existsByNameIgnoreCase("IT Support"))
                                .thenReturn(true);

                // Act and Assert
                assertThrows(
                                BusinessException.class,
                                () -> departmentService.createDepartment(request));

                // Save must not be called for duplicate departments.
                verify(departmentRepository, never())
                                .save(any(Department.class));
        }

        @Test
        void shouldTrimDepartmentNameBeforeSaving() {

                // Arrange
                DepartmentCreateRequest request = new DepartmentCreateRequest();

                request.setName("  Finance  ");
                request.setDescription("Finance department");

                when(departmentRepository.existsByNameIgnoreCase("Finance"))
                                .thenReturn(false);

                when(departmentRepository.saveAndFlush(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.createDepartment(request);

                // Assert
                assertNotNull(response);
                assertEquals("Finance", response.name());

                verify(departmentRepository)
                                .existsByNameIgnoreCase("Finance");

                verify(departmentRepository)
                                .saveAndFlush(any(Department.class));
        }

        @Test
        void shouldRetrieveAllDepartmentsWithPagination() {

                // Arrange
                Department department1 = new Department("IT Support", "IT support department");

                Department department2 = new Department("Finance", "Finance department");

                List<Department> departments = List.of(department1, department2);

                PageRequest pageable = PageRequest.of(0, 10, Sort.by("name").ascending());

                Page<Department> departmentPage = new PageImpl<>(departments, pageable, departments.size());

                when(departmentRepository.findAll(pageable))
                                .thenReturn(departmentPage);

                // Act
                Page<DepartmentResponse> response = departmentService.getAllDepartments(pageable);

                // Assert
                assertNotNull(response);
                assertEquals(2, response.getTotalElements());
                assertEquals(1, response.getTotalPages());
                assertEquals(2, response.getContent().size());

                assertEquals("IT Support", response.getContent().get(0).name());
                assertEquals("Finance", response.getContent().get(1).name());

                verify(departmentRepository).findAll(pageable);
        }

        @Test
        void shouldReturnEmptyPageWhenNoDepartmentsExist() {

                // Arrange
                PageRequest pageable = PageRequest.of(0, 10);

                Page<Department> emptyPage = new PageImpl<>(List.of(), pageable, 0);

                when(departmentRepository.findAll(pageable))
                                .thenReturn(emptyPage);

                // Act
                Page<DepartmentResponse> response = departmentService.getAllDepartments(pageable);

                // Assert
                assertNotNull(response);
                assertTrue(response.isEmpty());
                assertEquals(0, response.getTotalElements());
                assertEquals(0, response.getContent().size());

                verify(departmentRepository).findAll(pageable);
        }

        @Test
        void shouldRetrieveDepartmentByIdSuccessfully() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("IT Support", "IT support department");

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                // Act
                DepartmentResponse response = departmentService.getDepartmentById(departmentId);

                // Assert
                assertNotNull(response);
                assertEquals("IT Support", response.name());
                assertEquals("IT support department", response.description());

                verify(departmentRepository).findById(departmentId);
        }

        @Test
        void shouldThrowExceptionWhenDepartmentIdDoesNotExist() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.empty());

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentService.getDepartmentById(departmentId));

                verify(departmentRepository).findById(departmentId);
        }

        @Test
        void shouldUpdateDepartmentSuccessfully() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("IT Support", "Old description");

                department.setActive(true);

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();

                request.setName("Technology Support");
                request.setDescription("Updated description");

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                when(departmentRepository.existsByNameIgnoreCaseAndIdNot(
                                "Technology Support", departmentId))
                                .thenReturn(false);

                when(departmentRepository.save(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.updateDepartment(departmentId, request);

                // Assert
                assertNotNull(response);
                assertEquals("Technology Support", response.name());
                assertEquals("Updated description", response.description());
                assertTrue(response.active());

                verify(departmentRepository)
                                .existsByNameIgnoreCaseAndIdNot(
                                                "Technology Support", departmentId);

                verify(departmentRepository).save(department);
        }

        @Test
        void shouldThrowExceptionWhenUpdatedDepartmentDoesNotExist() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();

                request.setName("Technology Support");
                request.setDescription("Updated description");

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.empty());

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentService.updateDepartment(
                                                departmentId, request));

                verify(departmentRepository, never())
                                .save(any(Department.class));
        }

        @Test
        void shouldThrowExceptionWhenUpdatedNameAlreadyExists() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("IT Support", "IT support department");

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();

                request.setName("Finance");
                request.setDescription("Updated description");

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                when(departmentRepository.existsByNameIgnoreCaseAndIdNot(
                                "Finance", departmentId))
                                .thenReturn(true);

                // Act and Assert
                assertThrows(
                                BusinessException.class,
                                () -> departmentService.updateDepartment(
                                                departmentId, request));

                verify(departmentRepository, never())
                                .save(any(Department.class));
        }

        @Test
        void shouldPreserveInactiveStatusWhenUpdatingDepartment() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("Finance", "Finance department");

                department.setActive(false);

                DepartmentUpdateRequest request = new DepartmentUpdateRequest();

                request.setName("Finance Operations");
                request.setDescription("Updated finance description");

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                when(departmentRepository.existsByNameIgnoreCaseAndIdNot(
                                "Finance Operations", departmentId))
                                .thenReturn(false);

                when(departmentRepository.save(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.updateDepartment(departmentId, request);

                // Assert
                assertEquals("Finance Operations", response.name());
                assertFalse(response.active());
        }

        @Test
        void shouldActivateDepartmentSuccessfully() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("IT Support", "IT support department");

                department.setActive(false);

                DepartmentStatusRequest request = new DepartmentStatusRequest();

                request.setActive(true);

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                when(departmentRepository.save(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.updateDepartmentStatus(
                                departmentId, request);

                // Assert
                assertNotNull(response);
                assertTrue(response.active());

                verify(departmentRepository).save(department);
        }

        @Test
        void shouldDeactivateDepartmentSuccessfully() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                Department department = new Department("Finance", "Finance department");

                department.setActive(true);

                DepartmentStatusRequest request = new DepartmentStatusRequest();

                request.setActive(false);

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.of(department));

                when(departmentRepository.save(any(Department.class)))
                                .thenAnswer(invocation -> invocation.getArgument(0));

                // Act
                DepartmentResponse response = departmentService.updateDepartmentStatus(
                                departmentId, request);

                // Assert
                assertNotNull(response);
                assertFalse(response.active());

                verify(departmentRepository).save(department);
        }

        @Test
        void shouldThrowExceptionWhenUpdatingStatusOfUnknownDepartment() {

                // Arrange
                UUID departmentId = UUID.randomUUID();

                DepartmentStatusRequest request = new DepartmentStatusRequest();

                request.setActive(false);

                when(departmentRepository.findById(departmentId))
                                .thenReturn(Optional.empty());

                // Act and Assert
                assertThrows(
                                ResourceNotFoundException.class,
                                () -> departmentService.updateDepartmentStatus(
                                                departmentId, request));

                verify(departmentRepository, never())
                                .save(any(Department.class));
        }

}

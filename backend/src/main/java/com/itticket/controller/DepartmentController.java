
package com.itticket.controller;

import com.itticket.dto.request.DepartmentCreateRequest;
import com.itticket.dto.request.DepartmentStatusRequest;
import com.itticket.dto.request.DepartmentUpdateRequest;
import com.itticket.dto.response.DepartmentResponse;
import com.itticket.service.DepartmentService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.UUID;

/**
 * REST controller for department management.
 *
 * Handles incoming department API requests
 * and delegates business logic to DepartmentService.
 */
@RestController
@RequestMapping("/api/v1/departments")
@Tag(name = "Department Management", description = "APIs for managing departments")
@SecurityRequirement(name = "Bearer Authentication")
public class DepartmentController {

    private final DepartmentService departmentService;

    /**
     * Constructor injection.
     */
    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    /**
     * Creates a new department.
     *
     * Only users with ADMIN role can access this endpoint.
     *
     * @param request department creation details
     * @return created department with HTTP 201
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create department", description = "Creates a new department. Requires ADMIN role.")
    public ResponseEntity<DepartmentResponse> createDepartment(
            @Valid @RequestBody DepartmentCreateRequest request) {

        // Delegate department creation to the service layer.
        DepartmentResponse response = departmentService.createDepartment(request);

        // Return HTTP 201 Created with the created department.
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Retrieves all departments with pagination.
     *
     * Accessible to authenticated users.
     *
     * Default page: 0
     * Default size: 20
     * Maximum size: 100
     *
     * Departments are sorted by name in ascending order.
     *
     * @param page requested page number
     * @param size number of departments per page
     * @return paginated department responses
     */
    @GetMapping
    @Operation(summary = "Get all departments", description = "Retrieves departments with pagination. Requires authentication.")
    public ResponseEntity<Page<DepartmentResponse>> getAllDepartments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        // Validate pagination parameters.
        if (page < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page number cannot be negative");
        }

        if (size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be between 1 and 100");
        }

        // Create pagination request sorted by department name.
        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.ASC, "name"));

        // Retrieve departments from service layer.
        Page<DepartmentResponse> response = departmentService.getAllDepartments(pageable);

        return ResponseEntity.ok(response);
    }

    /**
     * Retrieves a department using its UUID.
     *
     * Accessible to authenticated users.
     *
     * @param id department UUID
     * @return department details
     */
    @GetMapping("/{id}")
    @Operation(summary = "Get department by ID", description = "Retrieves a department using its UUID. Requires authentication.")
    public ResponseEntity<DepartmentResponse> getDepartmentById(
            @PathVariable UUID id) {

        // Retrieve department from service layer.
        DepartmentResponse response = departmentService.getDepartmentById(id);

        // Return HTTP 200 OK.
        return ResponseEntity.ok(response);
    }

    /**
     * Updates an existing department.
     *
     * Only ADMIN users are allowed to update departments.
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update department", description = "Updates department details. Requires ADMIN role.")
    public ResponseEntity<DepartmentResponse> updateDepartment(
            @PathVariable UUID id,
            @Valid @RequestBody DepartmentUpdateRequest request) {

        // Delegate the update operation to the service layer.
        DepartmentResponse response = departmentService.updateDepartment(id, request);

        // Return HTTP 200 OK with the updated department.
        return ResponseEntity.ok(response);
    }

    /**
     * Activates or deactivates an existing department.
     *
     * Only ADMIN users are allowed to change department status.
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update department status", description = "Activates or deactivates a department. Requires ADMIN role.")
    public ResponseEntity<DepartmentResponse> updateDepartmentStatus(
            @PathVariable UUID id,
            @Valid @RequestBody DepartmentStatusRequest request) {

        // Delegate the status update to the service layer.
        DepartmentResponse response = departmentService.updateDepartmentStatus(id, request);

        // Return HTTP 200 OK with the updated department.
        return ResponseEntity.ok(response);
    }

}

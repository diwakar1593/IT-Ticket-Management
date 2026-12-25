
package com.itticket.service;

import com.itticket.dto.request.DepartmentCreateRequest;
import com.itticket.dto.request.DepartmentStatusRequest;
import com.itticket.dto.request.DepartmentUpdateRequest;
import com.itticket.dto.response.DepartmentResponse;
import com.itticket.entity.Department;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.DepartmentMapper;
import com.itticket.repository.DepartmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.UUID;

/**
 * Service layer responsible for department business operations.
 */
@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;

    /**
     * Constructor injection for required dependencies.
     */
    public DepartmentService(
            DepartmentRepository departmentRepository,
            DepartmentMapper departmentMapper) {

        this.departmentRepository = departmentRepository;
        this.departmentMapper = departmentMapper;
    }

    /**
     * Creates a new department.
     *
     * @param request department creation details
     * @return created department response
     */
    @Transactional
    public DepartmentResponse createDepartment(
            DepartmentCreateRequest request) {

        // Step 1: Check whether the department name already exists.
        boolean departmentExists = departmentRepository.existsByNameIgnoreCase(
                request.getName().trim());

        // Step 2: Reject duplicate department names.
        if (departmentExists) {
            throw new BusinessException(
                    "Department with this name already exists");
        }

        // Step 3: Create the department entity.
        Department department = new Department(
                request.getName().trim(),
                request.getDescription() == null
                        ? null
                        : request.getDescription().trim());

        // Step 4: Save the department in the database.
        Department savedDepartment = departmentRepository.saveAndFlush(department);

        // Step 5: Convert the saved entity into a response DTO.
        return departmentMapper.toResponse(savedDepartment);
    }

    /**
     * Retrieves all departments using pagination.
     *
     * Includes both active and inactive departments.
     *
     * @param pageable pagination and sorting information
     * @return paginated department response DTOs
     */
    @Transactional(readOnly = true)
    public Page<DepartmentResponse> getAllDepartments(Pageable pageable) {

        // Retrieve departments from the database.
        Page<Department> departments = departmentRepository.findAll(pageable);

        // Convert each Department entity into DepartmentResponse.
        return departments.map(departmentMapper::toResponse);
    }

    /**
     * Retrieves a department by its UUID.
     *
     * @param departmentId unique department identifier
     * @return department response DTO
     * @throws ResourceNotFoundException if department does not exist
     */
    @Transactional(readOnly = true)
    public DepartmentResponse getDepartmentById(UUID departmentId) {

        // Find department by ID.
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + departmentId));

        // Convert entity into response DTO.
        return departmentMapper.toResponse(department);
    }

    /**
     * Updates the name and description of an existing department.
     *
     * Department active status is not modified here.
     *
     * @param departmentId department UUID
     * @param request      updated department details
     * @return updated department response
     */
    @Transactional
    public DepartmentResponse updateDepartment(
            UUID departmentId,
            DepartmentUpdateRequest request) {

        // Step 1: Find the existing department.
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + departmentId));

        // Step 2: Normalize the department name.
        String updatedName = request.getName().trim();

        // Step 3: Check whether another department uses this name.
        boolean duplicateName = departmentRepository.existsByNameIgnoreCaseAndIdNot(
                updatedName,
                departmentId);

        // Step 4: Reject duplicate names.
        if (duplicateName) {
            throw new BusinessException(
                    "Another department with this name already exists");
        }

        // Step 5: Update editable fields only.
        department.setName(updatedName);

        department.setDescription(
                request.getDescription() == null
                        ? null
                        : request.getDescription().trim());

        // Step 6: Save updated department.
        Department updatedDepartment = departmentRepository.save(department);

        // Step 7: Return response DTO.
        return departmentMapper.toResponse(updatedDepartment);
    }

    /**
     * Activates or deactivates a department.
     *
     * The department record is retained in the database.
     *
     * @param departmentId department UUID
     * @param request      requested active status
     * @return updated department response
     */
    @Transactional
    public DepartmentResponse updateDepartmentStatus(
            UUID departmentId,
            DepartmentStatusRequest request) {

        // Step 1: Find the department.
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + departmentId));

        // Step 2: Update active status.
        department.setActive(request.getActive());

        // Step 3: Save the updated department.
        Department updatedDepartment = departmentRepository.save(department);

        // Step 4: Convert entity into response DTO.
        return departmentMapper.toResponse(updatedDepartment);
    }

}

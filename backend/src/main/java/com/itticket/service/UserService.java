
package com.itticket.service;

import com.itticket.dto.request.UserCreateRequest;
import com.itticket.dto.request.UserStatusRequest;
import com.itticket.dto.request.UserUpdateRequest;
import com.itticket.dto.response.UserResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Department;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.UserMapper;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.DepartmentRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Service layer responsible for user management operations.
 */
@Service
public class UserService {

    private final AppUserRepository appUserRepository;
    private final DepartmentRepository departmentRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    /**
     * Constructor injection for required dependencies.
     */
    public UserService(
            AppUserRepository appUserRepository,
            DepartmentRepository departmentRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder) {

        this.appUserRepository = appUserRepository;
        this.departmentRepository = departmentRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Creates a new user.
     */
    @Transactional
    public UserResponse createUser(UserCreateRequest request) {

        // Step 1: Normalize employee ID.
        String employeeId = normalizeEmployeeId(request.getEmployeeId());

        // Step 2: Check for duplicate employee ID.
        if (employeeId != null
                && appUserRepository.existsByEmployeeId(employeeId)) {

            throw new BusinessException(
                    "User with this employee ID already exists");
        }

        // Step 3: Normalize and validate email.
        String email = request.getEmail().trim();

        if (appUserRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(
                    "User with this email already exists");
        }

        // Step 4: Validate department if supplied.
        Department department = getActiveDepartment(
                request.getDepartmentId());

        // Step 5: Encode the password.
        String encodedPassword = passwordEncoder.encode(
                request.getPassword());

        // Step 6: Create the user entity.
        AppUser user = new AppUser(
                employeeId,
                request.getFullName().trim(),
                email,
                encodedPassword,
                request.getRole(),
                department
        );

        // Step 7: Save the user.
        AppUser savedUser = appUserRepository.save(user);

        // Step 8: Return safe response DTO.
        return userMapper.toResponse(savedUser);
    }

    /**
     * Retrieves all users using pagination.
     *
     * Includes active and inactive users.
     */
    @Transactional(readOnly = true)
    public Page<UserResponse> getAllUsers(Pageable pageable) {

        Page<AppUser> users = appUserRepository.findAll(pageable);

        return users.map(userMapper::toResponse);
    }

    /**
     * Retrieves a user by UUID.
     */
    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID userId) {

        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        return userMapper.toResponse(user);
    }

    /**
     * Updates an existing user's profile.
     *
     * Password and active status are not modified here.
     */
    @Transactional
    public UserResponse updateUser(
            UUID userId,
            UserUpdateRequest request) {

        // Step 1: Find existing user.
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        // Step 2: Normalize employee ID.
        String employeeId = normalizeEmployeeId(
                request.getEmployeeId());

        // Step 3: Check employee ID uniqueness.
        if (employeeId != null
                && appUserRepository.existsByEmployeeIdAndIdNot(
                        employeeId, userId)) {

            throw new BusinessException(
                    "Another user with this employee ID already exists");
        }

        // Step 4: Normalize and check email uniqueness.
        String email = request.getEmail().trim();

        if (appUserRepository.existsByEmailIgnoreCaseAndIdNot(
                email, userId)) {

            throw new BusinessException(
                    "Another user with this email already exists");
        }

        // Step 5: Validate the requested department.
        Department department = getActiveDepartment(
                request.getDepartmentId());

        // Step 6: Update editable fields.
        user.setEmployeeId(employeeId);
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setRole(request.getRole());
        user.setDepartment(department);

        // Step 7: Save updated user.
        AppUser updatedUser = appUserRepository.save(user);

        // Step 8: Return response DTO.
        return userMapper.toResponse(updatedUser);
    }

    /**
     * Activates or deactivates a user account.
     */
    @Transactional
    public UserResponse updateUserStatus(
            UUID userId,
            UserStatusRequest request) {

        // Step 1: Find the user.
        AppUser user = appUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with ID: " + userId));

        // Step 2: Update active status.
        user.setActive(request.getActive());

        // Step 3: Save updated user.
        AppUser updatedUser = appUserRepository.save(user);

        // Step 4: Return response DTO.
        return userMapper.toResponse(updatedUser);
    }

    /**
     * Retrieves and validates an active department.
     *
     * A null department ID means no department assignment.
     */
    private Department getActiveDepartment(UUID departmentId) {

        if (departmentId == null) {
            return null;
        }

        Department department = departmentRepository.findById(
                departmentId
        ).orElseThrow(() -> new ResourceNotFoundException(
                "Department not found with ID: " + departmentId));

        if (!department.isActive()) {
            throw new BusinessException(
                    "Cannot assign user to an inactive department");
        }

        return department;
    }

    /**
     * Converts blank employee IDs to null and trims valid values.
     */
    private String normalizeEmployeeId(String employeeId) {

        if (employeeId == null || employeeId.isBlank()) {
            return null;
        }

        return employeeId.trim();
    }
}

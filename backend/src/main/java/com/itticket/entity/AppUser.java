package com.itticket.entity;

import com.itticket.enums.UserRole;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Represents a user of the IT Ticket Management System.
 *
 * Database table: app_users
 *
 * Supported roles:
 * EMPLOYEE, SUPPORT_ENGINEER, ADMIN, MANAGER
 */
@Entity
@Table(name = "app_users")
public class AppUser {

    // Primary key.
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    // Organization-provided employee identifier.
    @Column(name = "employee_id", length = 50, unique = true)
    private String employeeId;

    // Full name of the user.
    @Column(name = "full_name", length = 150, nullable = false)
    private String fullName;

    // User email address.
    // Case-insensitive uniqueness is enforced by the database index.
    @Column(name = "email", length = 320, nullable = false)
    private String email;

    // Stores the encoded password, never the plain-text password.
    @Column(name = "password_hash", length = 255, nullable = false)
    private String passwordHash;

    // User role stored as its enum name.
    @Enumerated(EnumType.STRING)
    @Column(name = "role", length = 30, nullable = false)
    private UserRole role;

    // Department to which the user belongs.
    // department_id is nullable in the database.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    // Indicates whether the user account is active.
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    // Record creation timestamp.
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    // Record modification timestamp.
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    // Required by JPA.
    protected AppUser() {
    }

    // Constructor for creating a user.
    public AppUser(
            String employeeId,
            String fullName,
            String email,
            String passwordHash,
            UserRole role,
            Department department
    ) {
        this.employeeId = employeeId;
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.department = department;
    }

    // Getters and setters.

    public UUID getId() {
        return id;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public Department getDepartment() {
        return department;
    }

    public void setDepartment(Department department) {
        this.department = department;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
package com.itticket.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Represents an organizational department.
 *
 * Database table: departments
 */
@Entity
@Table(name = "departments")
public class Department {

    // Primary key generated as UUID.
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    // Department name must be unique and cannot be null.
    @Column(name = "name", length = 100, nullable = false, unique = true)
    private String name;

    // Optional department description.
    @Column(name = "description", length = 500)
    private String description;

    // Indicates whether the department is active.
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    // Automatically populated when the record is created.
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    // Automatically updated when the record changes.
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    // Required by JPA.
    protected Department() {
    }

    // Constructor for creating a department.
    public Department(String name, String description) {
        this.name = name;
        this.description = description;
    }

    // Getters and setters.

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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
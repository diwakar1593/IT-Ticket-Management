
package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for creating a new department.
 *
 * This class accepts department details from the REST API.
 * It does not represent a database entity.
 */
public class DepartmentCreateRequest {

    /**
     * Name of the department.
     *
     * Required.
     * Maximum length: 100 characters.
     */
    @NotBlank(message = "Department name is required")
    @Size(
        max = 100,
        message = "Department name cannot exceed 100 characters"
    )
    private String name;

    /**
     * Optional description of the department.
     *
     * Maximum length: 500 characters.
     */
    @Size(
        max = 500,
        message = "Department description cannot exceed 500 characters"
    )
    private String description;

    // Default constructor required for JSON deserialization.
    public DepartmentCreateRequest() {
    }

    // Getters and setters.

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
}

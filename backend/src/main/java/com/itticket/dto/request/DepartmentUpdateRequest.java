
package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for updating an existing department.
 *
 * The department ID is supplied through the API URL.
 * This DTO contains only editable department details.
 */
public class DepartmentUpdateRequest {

    /**
     * Updated department name.
     *
     * Required and limited to 100 characters.
     */
    @NotBlank(message = "Department name is required")
    @Size(
        max = 100,
        message = "Department name cannot exceed 100 characters"
    )
    private String name;

    /**
     * Updated department description.
     *
     * Optional and limited to 500 characters.
     */
    @Size(
        max = 500,
        message = "Department description cannot exceed 500 characters"
    )
    private String description;

    // Default constructor for JSON deserialization.
    public DepartmentUpdateRequest() {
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

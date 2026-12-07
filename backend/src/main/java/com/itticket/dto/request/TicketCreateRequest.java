
package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Request DTO for creating a new IT support ticket.
 *
 * This class accepts user input from the REST API.
 * It does not represent a database entity.
 */
public class TicketCreateRequest {

    /**
     * Short title describing the issue.
     *
     * Required.
     * Maximum length: 200 characters.
     */
    @NotBlank(message = "Ticket title is required")
    @Size(
        max = 200,
        message = "Ticket title cannot exceed 200 characters"
    )
    private String title;

    /**
     * Detailed description of the issue.
     *
     * Required.
     * API limit: 10,000 characters.
     */
    @NotBlank(message = "Ticket description is required")
    @Size(
        max = 10000,
        message = "Ticket description cannot exceed 10000 characters"
    )
    private String description;

    /**
     * UUID of the selected ticket category.
     *
     * Example: Hardware, Software, Network.
     */
    @NotNull(message = "Ticket category is required")
    private UUID categoryId;

    /**
     * UUID of the selected ticket priority.
     *
     * Example: LOW, MEDIUM, HIGH, CRITICAL.
     */
    @NotNull(message = "Ticket priority is required")
    private UUID priorityId;

    /**
     * Optional expected completion date and time.
     */
    private OffsetDateTime dueAt;

    // Default constructor required for JSON deserialization.
    public TicketCreateRequest() {
    }

    // Getters and setters.

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public UUID getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(UUID categoryId) {
        this.categoryId = categoryId;
    }

    public UUID getPriorityId() {
        return priorityId;
    }

    public void setPriorityId(UUID priorityId) {
        this.priorityId = priorityId;
    }

    public OffsetDateTime getDueAt() {
        return dueAt;
    }

    public void setDueAt(OffsetDateTime dueAt) {
        this.dueAt = dueAt;
    }
}

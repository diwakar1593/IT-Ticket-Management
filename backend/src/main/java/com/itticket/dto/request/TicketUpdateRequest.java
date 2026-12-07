
package com.itticket.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Request DTO for updating an existing ticket.
 *
 * This DTO supports full updates (PUT-style).
 * Required fields must be supplied by the client.
 */
public class TicketUpdateRequest {

    /**
     * Updated ticket title.
     */
    @NotBlank(message = "Ticket title is required")
    @Size(
        max = 200,
        message = "Ticket title cannot exceed 200 characters"
    )
    private String title;

    /**
     * Updated issue description.
     */
    @NotBlank(message = "Ticket description is required")
    @Size(
        max = 10000,
        message = "Ticket description cannot exceed 10000 characters"
    )
    private String description;

    /**
     * UUID of the updated ticket category.
     */
    @NotNull(message = "Ticket category is required")
    private UUID categoryId;

    /**
     * UUID of the updated ticket priority.
     */
    @NotNull(message = "Ticket priority is required")
    private UUID priorityId;

    /**
     * Optional due date.
     *
     * A null value means the due date should be cleared.
     */
    private OffsetDateTime dueAt;

    // Default constructor for JSON deserialization.
    public TicketUpdateRequest() {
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

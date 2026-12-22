
package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Response DTO containing department information.
 *
 * This object is returned by Department REST APIs.
 * It does not expose the JPA entity directly.
 */
public record DepartmentResponse(

    // Unique department database identifier.
    UUID id,

    // Department name.
    String name,

    // Department description.
    String description,

    // Indicates whether the department is active.
    boolean active,

    // Audit timestamps.
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt

) {
}

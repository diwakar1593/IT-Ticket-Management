
package com.itticket.dto.response;

import com.itticket.enums.UserRole;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String employeeId,
        String fullName,
        String email,
        UserRole role,
        UUID departmentId,
        String departmentName,
        boolean active,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}

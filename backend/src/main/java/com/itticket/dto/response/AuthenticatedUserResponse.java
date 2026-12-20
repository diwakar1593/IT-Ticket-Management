
package com.itticket.dto.response;

import java.util.UUID;

public record AuthenticatedUserResponse(
        UUID id,
        String employeeId,
        String fullName,
        String email,
        String role
) {
}

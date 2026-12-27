
package com.itticket.dto.response;

import java.util.UUID;

public record PriorityResponse(
        UUID id,
        String code,
        String name,
        Integer displayOrder
) {
}

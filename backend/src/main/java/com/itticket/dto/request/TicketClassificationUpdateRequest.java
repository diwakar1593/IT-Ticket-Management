package com.itticket.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record TicketClassificationUpdateRequest(

        UUID priorityId,

        UUID categoryId
) {
    // At least one field must be supplied.
    public boolean hasAtLeastOneValue() {
        return priorityId != null || categoryId != null;
    }
}

package com.itticket.dto.response;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * Standard API error response.
 *
 * All API errors use this structure so frontend applications
 * can handle errors consistently.
 */
public record ApiErrorResponse(

        // Time when the error occurred.
        OffsetDateTime timestamp,

        // HTTP status code.
        int status,

        // HTTP status description.
        String error,

        // Human-readable error message.
        String message,

        // API endpoint where the error occurred.
        String path,

        // Field-level validation errors, if any.
        Map<String, String> validationErrors

) {
}

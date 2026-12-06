
package com.itticket.health;

import java.time.Instant;

/**
 * Standard response DTO for application health.
 *
 * Using a Java record provides:
 * - Immutable response object
 * - Automatic constructor
 * - Automatic getters
 */
public record HealthResponse(
        String status,
        String application,
        Instant timestamp
) {
}

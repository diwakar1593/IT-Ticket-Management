
package com.itticket.health;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


import java.time.Instant;

/**
 * Provides basic application health information.
 */
@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    /**
     * Checks whether the application API is running.
     *
     * @return HTTP 200 with application health information.
     */
    @GetMapping
    public ResponseEntity<HealthResponse> getHealth() {

        HealthResponse response = new HealthResponse(
                "UP",
                "it-ticket-backend",
                Instant.now()
        );

        return ResponseEntity.ok(response);
    }
}

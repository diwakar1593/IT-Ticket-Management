
package com.itticket;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main entry point for the Enterprise IT Ticket Management System.
 *
 * @SpringBootApplication enables:
 * 1. Auto configuration
 * 2. Component scanning
 * 3. Spring Boot configuration
 */
@SpringBootApplication
public class ITTicketApplication {

    public static void main(String[] args) {

        SpringApplication.run(ITTicketApplication.class, args);

    }
}

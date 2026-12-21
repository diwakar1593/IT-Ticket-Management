
package com.itticket.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Central configuration for OpenAPI documentation.
 *
 * Defines API metadata and JWT Bearer authentication
 * support for Swagger UI.
 */
@Configuration
public class OpenApiConfig {

    /**
     * Configures API documentation metadata and
     * the JWT Bearer authentication scheme.
     */
    @Bean
    public OpenAPI customOpenAPI() {

        // API information displayed in Swagger UI.
        Info apiInfo = new Info()
                .title("Enterprise IT Ticket Management API")
                .description(
                        "REST API documentation for the Enterprise IT "
                        + "Ticket Management System. "
                        + "Supports user authentication and ticket management."
                )
                .version("v1.0.0")
                .contact(new Contact()
                        .name("IT Ticket Management Team"));

        // Define JWT Bearer authentication.
        SecurityScheme jwtScheme = new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .description(
                        "Enter your JWT access token. "
                        + "Do not include the 'Bearer ' prefix."
                );

        return new OpenAPI()
                .info(apiInfo)
                .components(new Components()
                        .addSecuritySchemes("Bearer Authentication", jwtScheme));
    }
}

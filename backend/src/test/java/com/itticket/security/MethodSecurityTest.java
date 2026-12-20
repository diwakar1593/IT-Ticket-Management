
package com.itticket.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
})
@Import(MethodSecurityTest.TestConfig.class)
class MethodSecurityTest {

    @Autowired
    private SecuredTestOperations securedOperations;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void admin_shouldAccessAdministrativeOperation() {

        authenticateAs("ADMIN");

        assertEquals(
                "Administrative operation completed",
                securedOperations.adminOperation()
        );
    }

    @Test
    void employee_shouldNotAccessAdministrativeOperation() {

        authenticateAs("EMPLOYEE");

        assertThrows(
                AccessDeniedException.class,
                () -> securedOperations.adminOperation()
        );
    }

    @Test
    void supportEngineer_shouldAccessTicketAssignment() {

        authenticateAs("SUPPORT_ENGINEER");

        assertEquals(
                "Ticket assigned",
                securedOperations.assignTicket()
        );
    }

    @Test
    void manager_shouldAccessTicketAssignment() {

        authenticateAs("MANAGER");

        assertEquals(
                "Ticket assigned",
                securedOperations.assignTicket()
        );
    }

    @Test
    void employee_shouldNotAccessTicketAssignment() {

        authenticateAs("EMPLOYEE");

        assertThrows(
                AccessDeniedException.class,
                () -> securedOperations.assignTicket()
        );
    }

    private void authenticateAs(String role) {

        var authentication =
                UsernamePasswordAuthenticationToken.authenticated(
                        "test-user",
                        null,
                        List.of(
                                new SimpleGrantedAuthority("ROLE_" + role)
                        )
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TestConfig {

        @Bean
        SecuredTestOperations securedTestOperations() {
            return new SecuredTestOperations();
        }
    }

    // Test-only bean. No production code is modified.
    static class SecuredTestOperations {

        @PreAuthorize("hasRole('ADMIN')")
        public String adminOperation() {
            return "Administrative operation completed";
        }

        @PreAuthorize(
                "hasAnyRole('SUPPORT_ENGINEER', 'ADMIN', 'MANAGER')"
        )
        public String assignTicket() {
            return "Ticket assigned";
        }
    }
}

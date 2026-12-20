
package com.itticket;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Basic integration test to verify that
 * the Spring Boot application starts successfully.
 */
@SpringBootTest(properties = {
    "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
    "app.jwt.expiration-ms=900000",
    "app.jwt.issuer=it-ticket-management"
})
class ITTicketApplicationTests {

    @Test
    void contextLoads() {

        // If the application context starts,
        // this test passes successfully.

    }
}

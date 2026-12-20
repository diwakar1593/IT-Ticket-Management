
package com.itticket.security;

import com.itticket.entity.AppUser;
import com.itticket.enums.UserRole;

import io.jsonwebtoken.JwtException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JwtServiceTest {

    private static final String TEST_SECRET =
            "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private JwtService jwtService;
    private AppUser appUser;
    private UserDetails userDetails;

    private final UUID userId =
            UUID.fromString("123e4567-e89b-12d3-a456-426614174000");

    @BeforeEach
    void setUp() {

        // Create JWT service with a test-only signing key.
        jwtService = new JwtService(
                TEST_SECRET,
                900000,
                "it-ticket-management"
        );

        // Mock the existing application user entity.
        appUser = mock(AppUser.class);

        when(appUser.getId()).thenReturn(userId);
        when(appUser.getEmail()).thenReturn("employee@test.com");
        when(appUser.getRole()).thenReturn(UserRole.EMPLOYEE);

        // Represent the same user in Spring Security.
        userDetails = User.withUsername("employee@test.com")
                .password("test-password-hash")
                .roles("EMPLOYEE")
                .build();
    }

    @Test
    void generateToken_shouldReturnNonEmptyToken() {

        String token = jwtService.generateToken(appUser);

        assertNotNull(token);
        assertFalse(token.isBlank());
        assertEquals(3, token.split("\\.").length);
    }

    @Test
    void extractUsername_shouldReturnCorrectEmail() {

        String token = jwtService.generateToken(appUser);

        String username = jwtService.extractUsername(token);

        assertEquals("employee@test.com", username);
    }

    @Test
    void extractUserId_shouldReturnCorrectUuid() {

        String token = jwtService.generateToken(appUser);

        UUID extractedId = jwtService.extractUserId(token);

        assertEquals(userId, extractedId);
    }

    @Test
    void extractRole_shouldReturnCorrectRole() {

        String token = jwtService.generateToken(appUser);

        String role = jwtService.extractRole(token);

        assertEquals("EMPLOYEE", role);
    }

    @Test
    void isTokenValid_shouldReturnTrueForValidToken() {

        String token = jwtService.generateToken(appUser);

        boolean result = jwtService.isTokenValid(
                token,
                userDetails
        );

        assertTrue(result);
    }

    @Test
    void isTokenValid_shouldRejectDifferentUsername() {

        String token = jwtService.generateToken(appUser);

        UserDetails differentUser =
                User.withUsername("another@test.com")
                        .password("password")
                        .roles("EMPLOYEE")
                        .build();

        assertFalse(
                jwtService.isTokenValid(token, differentUser)
        );
    }

    @Test
    void expiredToken_shouldThrowJwtException() throws Exception {

        // Create a token with a very short lifetime.
        JwtService shortLivedJwtService = new JwtService(
                TEST_SECRET,
                1,
                "it-ticket-management"
        );

        String token = shortLivedJwtService.generateToken(appUser);

        // Allow the token to expire.
        Thread.sleep(50);

        assertThrows(
                JwtException.class,
                () -> shortLivedJwtService.isTokenValid(
                        token,
                        userDetails
                )
        );
    }

    @Test
    void malformedToken_shouldThrowJwtException() {

        assertThrows(
                JwtException.class,
                () -> jwtService.extractUsername("invalid.jwt.token")
        );
    }
}
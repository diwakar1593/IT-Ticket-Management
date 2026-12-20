
package com.itticket.service;

import com.itticket.dto.request.LoginRequest;
import com.itticket.dto.response.LoginResponse;
import com.itticket.entity.AppUser;
import com.itticket.enums.UserRole;
import com.itticket.repository.AppUserRepository;
import com.itticket.security.JwtService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private JwtService jwtService;

    private AuthenticationService authenticationService;

    private AppUser appUser;

    private LoginRequest loginRequest;

    private final UUID userId = UUID.fromString(
            "123e4567-e89b-12d3-a456-426614174000"
    );

    private static final long EXPIRATION_MS = 900000L;

    @BeforeEach
    void setUp() {

        authenticationService = new AuthenticationService(
                authenticationManager,
                appUserRepository,
                jwtService,
                EXPIRATION_MS
        );

        appUser = mock(AppUser.class);

        loginRequest = new LoginRequest(
                "employee@test.com",
                "TestPassword123"
        );
    }

    @Test
    void login_shouldReturnTokenAndUserDetails() {

        // Arrange: Mock authenticated user details.
        when(appUser.getId()).thenReturn(userId);
        when(appUser.getEmployeeId()).thenReturn("EMP001");
        when(appUser.getFullName()).thenReturn("Test Employee");
        when(appUser.getEmail()).thenReturn("employee@test.com");
        when(appUser.getRole()).thenReturn(UserRole.EMPLOYEE);

        Authentication authentication =
                new UsernamePasswordAuthenticationToken(
                        "employee@test.com",
                        null
                );

        when(authenticationManager.authenticate(
                any(UsernamePasswordAuthenticationToken.class)
        )).thenReturn(authentication);

        when(appUserRepository.findByEmailIgnoreCase(
                "employee@test.com"
        )).thenReturn(Optional.of(appUser));

        when(jwtService.generateToken(appUser))
                .thenReturn("mock.jwt.token");

        // Act
        LoginResponse response = authenticationService.login(loginRequest);

        // Assert
        assertNotNull(response);

        assertEquals("mock.jwt.token", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(900L, response.expiresIn());

        assertNotNull(response.user());
        assertEquals(userId, response.user().id());
        assertEquals("EMP001", response.user().employeeId());
        assertEquals("Test Employee", response.user().fullName());
        assertEquals("employee@test.com", response.user().email());
        assertEquals(UserRole.EMPLOYEE.name(), response.user().role());

        verify(authenticationManager).authenticate(
                any(UsernamePasswordAuthenticationToken.class)
        );

        verify(appUserRepository).findByEmailIgnoreCase(
                "employee@test.com"
        );

        verify(jwtService).generateToken(appUser);
    }

    @Test
    void login_shouldRejectInvalidCredentials() {

        // Arrange
        when(authenticationManager.authenticate(
                any(UsernamePasswordAuthenticationToken.class)
        )).thenThrow(
                new BadCredentialsException("Invalid credentials")
        );

        // Act & Assert
        assertThrows(
                BadCredentialsException.class,
                () -> authenticationService.login(loginRequest)
        );

        verify(appUserRepository, never())
                .findByEmailIgnoreCase(anyString());

        verify(jwtService, never()).generateToken(any());
    }
}

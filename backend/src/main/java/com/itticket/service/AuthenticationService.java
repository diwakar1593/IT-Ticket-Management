
package com.itticket.service;

import com.itticket.dto.request.LoginRequest;
import com.itticket.dto.response.AuthenticatedUserResponse;
import com.itticket.dto.response.LoginResponse;
import com.itticket.entity.AppUser;
import com.itticket.repository.AppUserRepository;
import com.itticket.security.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final AppUserRepository appUserRepository;
    private final JwtService jwtService;
    private final long expirationMs;

    public AuthenticationService(
            AuthenticationManager authenticationManager,
            AppUserRepository appUserRepository,
            JwtService jwtService,
            @Value("${app.jwt.expiration-ms:900000}") long expirationMs) {

        this.authenticationManager = authenticationManager;
        this.appUserRepository = appUserRepository;
        this.jwtService = jwtService;
        this.expirationMs = expirationMs;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        // Step 1: Authenticate email and password.
        // AuthenticationManager delegates credential validation
        // to the configured DaoAuthenticationProvider and BCrypt.
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.email(),
                        request.password()
                )
        );

        // Step 2: Load the authenticated application user.
        AppUser user = appUserRepository
                .findByEmailIgnoreCase(request.email())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user could not be loaded"
                        )
                );

        // Step 3: Generate a signed JWT.
        String accessToken = jwtService.generateToken(user);

        // Step 4: Build a safe user response.
        AuthenticatedUserResponse userResponse =
                new AuthenticatedUserResponse(
                        user.getId(),
                        user.getEmployeeId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getRole().name()
                );

        // Step 5: Return the token and user information.
        return new LoginResponse(
                accessToken,
                "Bearer",
                expirationMs / 1000,
                userResponse
        );
    }
}

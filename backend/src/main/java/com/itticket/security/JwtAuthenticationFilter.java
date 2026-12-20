
package com.itticket.security;

import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        // Read the Authorization header.
        final String authorizationHeader =
                request.getHeader("Authorization");

        // Continue normally when no Bearer token is supplied.
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        // Extract the token after "Bearer ".
        final String jwt = authorizationHeader.substring(7);

        try {
            // Extract the email from the signed JWT.
            String email = jwtService.extractUsername(jwt);

            // Avoid replacing an existing authentication.
            if (email != null
                    && SecurityContextHolder.getContext()
                            .getAuthentication() == null) {

                // Load the latest user information from the database.
                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(email);

                // Validate token and ensure the account remains active.
                if (userDetails.isEnabled()
                        && userDetails.isAccountNonLocked()
                        && jwtService.isTokenValid(jwt, userDetails)) {

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    // Attach request details to the authentication.
                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    // Store authenticated user for this request.
                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);
                }
            }

        } catch (JwtException
                 | IllegalArgumentException
                 | UsernameNotFoundException exception) {

            // Invalid or expired tokens must not authenticate the request.
            SecurityContextHolder.clearContext();
        }

        // Continue through the remaining Spring Security filters.
        filterChain.doFilter(request, response);
    }
}

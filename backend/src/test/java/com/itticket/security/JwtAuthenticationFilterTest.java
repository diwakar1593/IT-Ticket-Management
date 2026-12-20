
package com.itticket.security;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private CustomUserDetailsService userDetailsService;

    @Mock
    private FilterChain filterChain;

    @InjectMocks
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    private MockHttpServletRequest request;
    private MockHttpServletResponse response;

    private UserDetails activeUser;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();

        request = new MockHttpServletRequest();
        response = new MockHttpServletResponse();

        activeUser = User.withUsername("employee@test.com")
                .password("test-password")
                .roles("EMPLOYEE")
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doFilter_shouldContinueWhenAuthorizationHeaderIsMissing()
            throws ServletException, IOException {

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(filterChain).doFilter(request, response);
        verifyNoInteractions(jwtService, userDetailsService);
    }

    @Test
    void doFilter_shouldIgnoreNonBearerAuthorizationHeader()
            throws ServletException, IOException {

        request.addHeader("Authorization", "Basic some-token");

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(filterChain).doFilter(request, response);
        verifyNoInteractions(jwtService, userDetailsService);
    }

    @Test
    void doFilter_shouldAuthenticateUserWhenTokenIsValid()
            throws ServletException, IOException {

        request.addHeader("Authorization", "Bearer valid.jwt.token");

        when(jwtService.extractUsername("valid.jwt.token"))
                .thenReturn("employee@test.com");

        when(userDetailsService.loadUserByUsername("employee@test.com"))
                .thenReturn(activeUser);

        when(jwtService.isTokenValid("valid.jwt.token", activeUser))
                .thenReturn(true);

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        assertNotNull(authentication);
        assertEquals("employee@test.com", authentication.getName());
        assertTrue(authentication.isAuthenticated());

        assertTrue(authentication.getAuthorities().stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_EMPLOYEE")));

        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilter_shouldNotAuthenticateWhenTokenIsInvalid()
            throws ServletException, IOException {

        request.addHeader("Authorization", "Bearer invalid.jwt.token");

        when(jwtService.extractUsername("invalid.jwt.token"))
                .thenThrow(new JwtException("Invalid token"));

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(filterChain).doFilter(request, response);
        verifyNoInteractions(userDetailsService);
    }

    @Test
    void doFilter_shouldNotAuthenticateInactiveUser()
            throws ServletException, IOException {

        request.addHeader("Authorization", "Bearer valid.jwt.token");

        UserDetails inactiveUser = User.withUsername("employee@test.com")
                .password("test-password")
                .roles("EMPLOYEE")
                .disabled(true)
                .build();

        when(jwtService.extractUsername("valid.jwt.token"))
                .thenReturn("employee@test.com");

        when(userDetailsService.loadUserByUsername("employee@test.com"))
                .thenReturn(inactiveUser);

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());

        verify(jwtService, never())
                .isTokenValid(anyString(), any(UserDetails.class));

        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilter_shouldNotAuthenticateWhenUserDoesNotExist()
            throws ServletException, IOException {

        request.addHeader("Authorization", "Bearer valid.jwt.token");

        when(jwtService.extractUsername("valid.jwt.token"))
                .thenReturn("unknown@test.com");

        when(userDetailsService.loadUserByUsername("unknown@test.com"))
                .thenThrow(new UsernameNotFoundException("User not found"));

        jwtAuthenticationFilter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(filterChain).doFilter(request, response);
    }
}

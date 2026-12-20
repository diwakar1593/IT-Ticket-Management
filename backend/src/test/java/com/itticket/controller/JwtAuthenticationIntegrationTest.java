
package com.itticket.controller;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
        "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.jwt.expiration-ms=900000",
        "app.jwt.issuer=it-ticket-management"
    }
)
class JwtAuthenticationIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private org.springframework.core.env.Environment environment;

    private RestClient restClient;

    private static final String JWT_SECRET =
            "0123456789abcdef0123456789abcdef";

    @BeforeEach
    void setUp() {

        restClient = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .build();
    }

    private HttpStatus getResponseStatus(String token) {

        try {

            var request = restClient.get()
                    .uri("/api/v1/tickets?page=0&size=5");

            if (token != null) {
                request.header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + token
                );
            }

            request.retrieve().toEntity(String.class);

            return HttpStatus.OK;

        } catch (HttpClientErrorException exception) {

            return (HttpStatus) exception.getStatusCode();
        }
    }

    @Test
    void shouldRejectRequestWithoutJwt() {

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                getResponseStatus(null)
        );
    }

    @Test
    void shouldRejectInvalidJwt() {

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                getResponseStatus("invalid.jwt.token")
        );
    }

    @Test
    void shouldRejectMalformedJwt() {

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                getResponseStatus("this-is-not-a-valid-jwt")
        );
    }

    @Test
    void shouldRejectExpiredJwt() {

        SecretKey key = Keys.hmacShaKeyFor(
                JWT_SECRET.getBytes(StandardCharsets.UTF_8)
        );

        long now = System.currentTimeMillis();

        String expiredToken = Jwts.builder()
                .subject("expired-user@example.test")
                .issuer("it-ticket-management")
                .issuedAt(new Date(now - 120_000))
                .expiration(new Date(now - 60_000))
                .signWith(key)
                .compact();

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                getResponseStatus(expiredToken)
        );
    }
}

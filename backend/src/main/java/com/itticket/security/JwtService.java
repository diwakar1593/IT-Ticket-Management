
package com.itticket.security;

import com.itticket.entity.AppUser;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;
    private final String issuer;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:900000}") long expirationMs,
            @Value("${app.jwt.issuer:it-ticket-management}") String issuer) {

        // Decode the Base64 secret and create an HMAC signing key.
        byte[] keyBytes = Decoders.BASE64.decode(secret);

        // HS256 requires a key of at least 256 bits.
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);

        if (expirationMs <= 0) {
            throw new IllegalArgumentException(
                    "JWT expiration must be greater than zero"
            );
        }

        this.expirationMs = expirationMs;
        this.issuer = issuer;
    }

    // Generate a signed JWT for an authenticated application user.
    public String generateToken(AppUser user) {

        Date issuedAt = new Date();
        Date expiration = new Date(
                issuedAt.getTime() + expirationMs
        );

        return Jwts.builder()
                .issuer(issuer)
                .subject(user.getEmail())
                .claim("userId", user.getId().toString())
                .claim("role", user.getRole().name())
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(signingKey)
                .compact();
    }

    // Extract the email address from the token subject.
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    // Extract the application user's UUID.
    public UUID extractUserId(String token) {

        String userId = extractAllClaims(token)
                .get("userId", String.class);

        return UUID.fromString(userId);
    }

    // Extract the user's application role.
    public String extractRole(String token) {
        return extractAllClaims(token)
                .get("role", String.class);
    }

    // Check token validity against the currently loaded user.
    public boolean isTokenValid(
            String token,
            UserDetails userDetails) {

        Claims claims = extractAllClaims(token);

        boolean usernameMatches =
                claims.getSubject().equals(userDetails.getUsername());

        boolean issuerMatches =
                issuer.equals(claims.getIssuer());

        boolean notExpired =
                claims.getExpiration().after(new Date());

        return usernameMatches && issuerMatches && notExpired;
    }

    // Verify the token signature and parse its claims.
    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(signingKey)
                .requireIssuer(issuer)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}

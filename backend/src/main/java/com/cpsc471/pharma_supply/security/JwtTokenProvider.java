package com.cpsc471.pharma_supply.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Date;
import java.util.List;

/**
 * Generates, signs, and validates JWT access tokens using JJWT 0.12.x.
 *
 * Access token claims:
 *   sub        — userId (String)
 *   username   — login username
 *   roles      — List<String> of role names (e.g. ["ADMIN"])
 *   facilityId — Long, present only when user is facility-scoped
 *
 * Signing algorithm: HS256 (HMAC-SHA-256).
 * The secret key must be ≥ 32 bytes; shorter keys are right-padded with zeros.
 */
@Component
public class JwtTokenProvider {

    private final SecretKey secretKey;
    private final long accessTokenExpiryMs;

    public JwtTokenProvider(JwtProperties props) {
        byte[] raw = props.getSecret().getBytes(StandardCharsets.UTF_8);
        // HS256 requires ≥ 32 bytes; pad or trim to exactly 32 bytes minimum
        byte[] keyBytes = raw.length >= 32 ? raw : Arrays.copyOf(raw, 32);
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.accessTokenExpiryMs = props.getAccessTokenExpiryMs();
    }

    /**
     * Generates a signed JWT access token.
     *
     * @param userId     the user's database ID
     * @param username   the user's login name
     * @param roles      list of role names (without the ROLE_ prefix)
     * @param facilityId nullable — omitted from the token when null
     */
    public String generateAccessToken(Long userId, String username,
                                      List<String> roles, Long facilityId) {
        Date now    = new Date();
        Date expiry = new Date(now.getTime() + accessTokenExpiryMs);

        var builder = Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("username", username)
                .claim("roles", roles)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(secretKey);

        if (facilityId != null) {
            builder.claim("facilityId", facilityId);
        }
        return builder.compact();
    }

    /**
     * Parses and validates the token, returning its claims payload.
     * Throws {@link JwtException} (or subclass) on any validation failure.
     */
    public Claims parseAndValidate(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /** Returns true only when the token parses and validates without error. */
    public boolean isValid(String token) {
        try {
            parseAndValidate(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}

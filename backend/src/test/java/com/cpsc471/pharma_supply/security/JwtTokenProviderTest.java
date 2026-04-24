package com.cpsc471.pharma_supply.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider provider;
    private JwtProperties props;

    @BeforeEach
    void setUp() {
        props = new JwtProperties();
        props.setSecret("testSecretKeyThatIsAtLeast32CharsLongPadding!");
        props.setAccessTokenExpiryMs(900_000L);   // 15 minutes
        provider = new JwtTokenProvider(props);
    }

    // ── Token generation ──────────────────────────────────────────────────────

    @Test
    void generateAccessToken_returnsNonBlankToken() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);
        assertNotNull(token);
        assertFalse(token.isBlank());
    }

    @Test
    void generateAccessToken_withoutFacilityId_doesNotIncludeClaim() {
        String token = provider.generateAccessToken(1L, "admin", List.of("ADMIN"), null);
        Claims claims = provider.parseAndValidate(token);
        assertNull(claims.get("facilityId"));
    }

    // ── Claim extraction ──────────────────────────────────────────────────────

    @Test
    void parseAndValidate_extractsSubjectAsUserId() {
        String token = provider.generateAccessToken(42L, "bob", List.of("AUDITOR"), 2L);
        Claims claims = provider.parseAndValidate(token);
        assertEquals("42", claims.getSubject());
    }

    @Test
    void parseAndValidate_extractsRoles() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);
        Claims claims = provider.parseAndValidate(token);
        @SuppressWarnings("unchecked")
        List<String> roles = (List<String>) claims.get("roles");
        assertEquals(List.of("PHARMACIST"), roles);
    }

    @Test
    void parseAndValidate_extractsFacilityId() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 7L);
        Claims claims = provider.parseAndValidate(token);
        assertEquals(7, ((Number) claims.get("facilityId")).intValue());
    }

    @Test
    void parseAndValidate_extractsUsername() {
        String token = provider.generateAccessToken(1L, "carol", List.of("MANUFACTURER"), 3L);
        Claims claims = provider.parseAndValidate(token);
        assertEquals("carol", claims.get("username", String.class));
    }

    // ── Validation ────────────────────────────────────────────────────────────

    @Test
    void isValid_returnsTrueForValidToken() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);
        assertTrue(provider.isValid(token));
    }

    @Test
    void isValid_returnsFalseForTamperedToken() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);
        String tampered = token.substring(0, token.length() - 4) + "XXXX";
        assertFalse(provider.isValid(tampered));
    }

    @Test
    void isValid_returnsFalseForEmptyString() {
        assertFalse(provider.isValid(""));
    }

    @Test
    void isValid_returnsFalseForGarbage() {
        assertFalse(provider.isValid("not.a.jwt"));
    }

    @Test
    void isValid_returnsFalseForExpiredToken() throws InterruptedException {
        props.setAccessTokenExpiryMs(1L);   // 1 ms TTL
        JwtTokenProvider shortLived = new JwtTokenProvider(props);
        String token = shortLived.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);
        Thread.sleep(50);
        assertFalse(shortLived.isValid(token));
    }

    // ── Different signing key ─────────────────────────────────────────────────

    @Test
    void parseAndValidate_differentKey_throwsException() {
        String token = provider.generateAccessToken(1L, "alice", List.of("PHARMACIST"), 2L);

        JwtProperties otherProps = new JwtProperties();
        otherProps.setSecret("completelydifferentSecretKeyThatIsAtLeast32Chars!");
        JwtTokenProvider otherProvider = new JwtTokenProvider(otherProps);

        assertFalse(otherProvider.isValid(token));
    }
}

package com.cpsc471.pharma_supply.security;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * JWT configuration bound from application.properties (prefix: app.jwt).
 *
 * Required environment variables in production:
 *   JWT_SECRET             — HS256 signing secret, ≥ 32 characters
 *   JWT_ACCESS_EXPIRY_MS   — access token TTL in milliseconds  (default 15 min)
 *   JWT_REFRESH_EXPIRY_MS  — refresh token TTL in milliseconds (default 7 days)
 *   JWT_COOKIE_SECURE      — set to true when serving over HTTPS
 */
@Component
@ConfigurationProperties(prefix = "app.jwt")
public class JwtProperties {

    private String secret = "devOnlySecretMustBeAtLeast32CharsLongForHS256xxxx";
    private long accessTokenExpiryMs  = 900_000L;        // 15 minutes
    private long refreshTokenExpiryMs = 604_800_000L;    // 7 days
    private boolean cookieSecure = false;

    public String getSecret() { return secret; }
    public void setSecret(String secret) { this.secret = secret; }

    public long getAccessTokenExpiryMs() { return accessTokenExpiryMs; }
    public void setAccessTokenExpiryMs(long accessTokenExpiryMs) {
        this.accessTokenExpiryMs = accessTokenExpiryMs;
    }

    public long getRefreshTokenExpiryMs() { return refreshTokenExpiryMs; }
    public void setRefreshTokenExpiryMs(long refreshTokenExpiryMs) {
        this.refreshTokenExpiryMs = refreshTokenExpiryMs;
    }

    public boolean isCookieSecure() { return cookieSecure; }
    public void setCookieSecure(boolean cookieSecure) { this.cookieSecure = cookieSecure; }
}

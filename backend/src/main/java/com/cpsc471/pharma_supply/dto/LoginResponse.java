package com.cpsc471.pharma_supply.dto;

/**
 * Returned by POST /api/auth/login and POST /api/auth/refresh.
 *
 * The refresh token itself is NOT included here — it is set as an
 * HttpOnly, SameSite=Strict cookie by the controller.
 */
public class LoginResponse {

    private String accessToken;
    private String tokenType = "Bearer";
    private long expiresIn;       // seconds until access token expires

    public LoginResponse() {}

    public LoginResponse(String accessToken, long expiresIn) {
        this.accessToken = accessToken;
        this.expiresIn   = expiresIn;
    }

    public String getAccessToken() { return accessToken; }
    public void setAccessToken(String accessToken) { this.accessToken = accessToken; }

    public String getTokenType() { return tokenType; }
    public void setTokenType(String tokenType) { this.tokenType = tokenType; }

    public long getExpiresIn() { return expiresIn; }
    public void setExpiresIn(long expiresIn) { this.expiresIn = expiresIn; }
}

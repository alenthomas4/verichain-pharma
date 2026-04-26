package com.cpsc471.pharma_supply.model;

import java.time.Instant;

public class RefreshToken {

    private Long id;
    private Long userId;
    /** SHA-256 hex of the raw UUID token — never store raw token */
    private String tokenHash;
    /** UUID shared across a rotation family; reuse of a revoked token revokes the whole family */
    private String tokenFamily;
    private Instant expiryDate;
    private boolean revoked;
    private Instant createdAt;

    public RefreshToken() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getTokenHash() { return tokenHash; }
    public void setTokenHash(String tokenHash) { this.tokenHash = tokenHash; }

    public String getTokenFamily() { return tokenFamily; }
    public void setTokenFamily(String tokenFamily) { this.tokenFamily = tokenFamily; }

    public Instant getExpiryDate() { return expiryDate; }
    public void setExpiryDate(Instant expiryDate) { this.expiryDate = expiryDate; }

    public boolean isRevoked() { return revoked; }
    public void setRevoked(boolean revoked) { this.revoked = revoked; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

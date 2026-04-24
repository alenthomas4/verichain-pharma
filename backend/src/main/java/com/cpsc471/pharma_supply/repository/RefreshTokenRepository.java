package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.RefreshToken;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

@Repository
public class RefreshTokenRepository {

    @Autowired
    private JdbcTemplate template;

    public void save(RefreshToken token) {
        template.update("""
                INSERT INTO refresh_token (userid, token_hash, token_family, expiry_date, revoked)
                VALUES (?, ?, ?, ?, ?)
                """,
                token.getUserId(),
                token.getTokenHash(),
                token.getTokenFamily(),
                Timestamp.from(token.getExpiryDate()),
                token.isRevoked());
    }

    public Optional<RefreshToken> findByTokenHash(String tokenHash) {
        List<RefreshToken> results = template.query(
                "SELECT * FROM refresh_token WHERE token_hash = ?",
                this::mapRow, tokenHash);
        return results.stream().findFirst();
    }

    /** Revoke a single token by its hash. */
    public void revokeByTokenHash(String tokenHash) {
        template.update(
                "UPDATE refresh_token SET revoked = TRUE WHERE token_hash = ?",
                tokenHash);
    }

    /** Revoke all tokens in the same rotation family (theft detection). */
    public void revokeFamily(String tokenFamily) {
        template.update(
                "UPDATE refresh_token SET revoked = TRUE WHERE token_family = ?",
                tokenFamily);
    }

    /** Revoke all active tokens for a user (global logout). */
    public void revokeAllForUser(Long userId) {
        template.update(
                "UPDATE refresh_token SET revoked = TRUE WHERE userid = ? AND revoked = FALSE",
                userId);
    }

    private RefreshToken mapRow(ResultSet rs, int rowNum) throws SQLException {
        RefreshToken t = new RefreshToken();
        t.setId(rs.getLong("id"));
        t.setUserId(rs.getLong("userid"));
        t.setTokenHash(rs.getString("token_hash"));
        t.setTokenFamily(rs.getString("token_family"));
        Timestamp expiry = rs.getTimestamp("expiry_date");
        if (expiry != null) t.setExpiryDate(expiry.toInstant());
        t.setRevoked(rs.getBoolean("revoked"));
        Timestamp created = rs.getTimestamp("created_at");
        if (created != null) t.setCreatedAt(created.toInstant());
        return t;
    }
}

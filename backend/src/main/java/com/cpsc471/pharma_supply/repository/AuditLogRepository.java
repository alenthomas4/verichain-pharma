package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.AuditLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class AuditLogRepository {

    @Autowired
    private JdbcTemplate template;

    public List<AuditLog> findAll() {
        String sql = "SELECT * FROM audit_log ORDER BY timestamp DESC";
        return template.query(sql, this::mapRow);
    }

    public Optional<AuditLog> findById(Long id) {
        String sql = "SELECT * FROM audit_log WHERE log_id = ?";
        List<AuditLog> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public List<AuditLog> findByUserId(Long userId) {
        String sql = "SELECT * FROM audit_log WHERE user_id = ? ORDER BY timestamp DESC";
        return template.query(sql, this::mapRow, userId);
    }

    public void save(AuditLog log) {
        String sql = """
                INSERT INTO audit_log (user_id, action_type, object_type, object_id)
                VALUES (?, ?, ?, ?)
                """;
        template.update(sql, log.getUserId(), log.getActionType(), log.getObjectType(), log.getObjectId());
    }

    private AuditLog mapRow(ResultSet rs, int rowNum) throws SQLException {
        AuditLog log = new AuditLog();
        log.setLogId(rs.getLong("log_id"));
        log.setUserId(rs.getLong("user_id"));
        if (rs.getTimestamp("timestamp") != null) {
            log.setTimestamp(rs.getTimestamp("timestamp").toLocalDateTime());
        }
        log.setActionType(rs.getString("action_type"));
        log.setObjectType(rs.getString("object_type"));
        log.setObjectId(rs.getString("object_id"));
        return log;
    }
}

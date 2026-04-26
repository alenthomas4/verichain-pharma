package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.UserAccount;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class UserAccountRepository {

    @Autowired
    private JdbcTemplate template;

    public List<UserAccount> findAll() {
        return template.query("SELECT * FROM user_account", this::mapRow);
    }

    public Optional<UserAccount> findById(Long id) {
        List<UserAccount> results = template.query(
                "SELECT * FROM user_account WHERE userid = ?", this::mapRow, id);
        return results.stream().findFirst();
    }

    public Optional<UserAccount> findByEmail(String email) {
        List<UserAccount> results = template.query(
                "SELECT * FROM user_account WHERE email = ?", this::mapRow, email);
        return results.stream().findFirst();
    }

    public Optional<UserAccount> findByUsername(String username) {
        List<UserAccount> results = template.query(
                "SELECT * FROM user_account WHERE username = ?", this::mapRow, username);
        return results.stream().findFirst();
    }

    public List<UserAccount> findByFacilityId(Long facilityId) {
        return template.query(
                "SELECT * FROM user_account WHERE facilityid = ?", this::mapRow, facilityId);
    }

    public void save(UserAccount u) {
        template.update("""
                INSERT INTO user_account (roleid, facilityid, username, fullname, email, passwordhash, accountstatus)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                u.getRoleId(), u.getFacilityId(), u.getUsername(),
                u.getFullName(), u.getEmail(), u.getPasswordHash(), u.getAccountStatus());
    }

    public void update(UserAccount u) {
        template.update("""
                UPDATE user_account
                   SET roleid = ?, facilityid = ?, username = ?, fullname = ?, email = ?,
                       passwordhash = ?, accountstatus = ?
                 WHERE userid = ?
                """,
                u.getRoleId(), u.getFacilityId(), u.getUsername(),
                u.getFullName(), u.getEmail(), u.getPasswordHash(),
                u.getAccountStatus(), u.getUserId());
    }

    public void updatePasswordHash(Long userId, String passwordHash) {
        template.update(
                "UPDATE user_account SET passwordhash = ? WHERE userid = ?",
                passwordHash, userId);
    }

    public void deleteById(Long id) {
        template.update("DELETE FROM user_account WHERE userid = ?", id);
    }

    private UserAccount mapRow(ResultSet rs, int rowNum) throws SQLException {
        UserAccount u = new UserAccount();
        u.setUserId(rs.getLong("userid"));
        u.setRoleId(rs.getLong("roleid"));
        // facilityid is nullable; rs.getLong returns 0 for NULL, wasNull() detects it
        long facilityIdVal = rs.getLong("facilityid");
        u.setFacilityId(rs.wasNull() ? null : facilityIdVal);
        u.setUsername(rs.getString("username")); // Not in the Schema as of right now
        u.setFullName(rs.getString("fullname"));
        u.setEmail(rs.getString("email"));
        u.setPasswordHash(rs.getString("passwordhash"));
        u.setAccountStatus(rs.getString("accountstatus"));
        return u;
    }
}

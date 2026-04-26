package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.Role;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class RoleRepository {

    @Autowired
    private JdbcTemplate template;

    public List<Role> findAll() {
        String sql = "SELECT * FROM role";
        return template.query(sql, this::mapRow);
    }

    public Optional<Role> findById(Long id) {
        String sql = "SELECT * FROM role WHERE roleid = ?";
        List<Role> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public Optional<Role> findByName(String roleName) {
        String sql = "SELECT * FROM role WHERE rolename = ?";
        List<Role> results = template.query(sql, this::mapRow, roleName);
        return results.stream().findFirst();
    }

    public void save(Role r) {
        String sql = "INSERT INTO role (rolename) VALUES (?)";
        template.update(sql, r.getRoleName());
    }

    public void deleteById(Long id) {
        String sql = "DELETE FROM role WHERE roleid = ?";
        template.update(sql, id);
    }

    private Role mapRow(ResultSet rs, int rowNum) throws SQLException {
        Role r = new Role();
        r.setRoleId(rs.getLong("roleid"));
        r.setRoleName(rs.getString("rolename"));
        return r;
    }
}

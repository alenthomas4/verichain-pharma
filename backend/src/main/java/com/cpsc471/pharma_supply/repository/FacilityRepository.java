package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.Facility;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class FacilityRepository {

    @Autowired
    private JdbcTemplate template;

    public List<Facility> findAll() {
        String sql = "SELECT * FROM facility";
        return template.query(sql, this::mapRow);
    }

    public Optional<Facility> findById(Long id) {
        String sql = "SELECT * FROM facility WHERE facility_id = ?";
        List<Facility> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public List<Facility> findByType(String type) {
        String sql = "SELECT * FROM facility WHERE type = ?";
        return template.query(sql, this::mapRow, type);
    }

    public void save(Facility f) {
        String sql = "INSERT INTO facility (p_company_id, name, address, type) VALUES (?, ?, ?, ?)";
        template.update(sql, f.getPCompanyId(), f.getName(), f.getAddress(), f.getType());
    }

    public void update(Facility f) {
        String sql = "UPDATE facility SET p_company_id = ?, name = ?, address = ?, type = ? WHERE facility_id = ?";
        template.update(sql, f.getPCompanyId(), f.getName(), f.getAddress(), f.getType(), f.getFacilityId());
    }

    public void deleteById(Long id) {
        String sql = "DELETE FROM facility WHERE facility_id = ?";
        template.update(sql, id);
    }

    private Facility mapRow(ResultSet rs, int rowNum) throws SQLException {
        Facility f = new Facility();
        f.setFacilityId(rs.getLong("facility_id"));
        f.setPCompanyId(rs.getLong("p_company_id"));
        f.setName(rs.getString("name"));
        f.setAddress(rs.getString("address"));
        f.setType(rs.getString("type"));
        return f;
    }
}

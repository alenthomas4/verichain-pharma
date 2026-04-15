package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.Drug;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class DrugRepostory {

    @Autowired
    private JdbcTemplate template;

    public List<Drug> findAll() {
        String sql = "SELECT * FROM drug";
        return template.query(sql, this::mapRow);
    }

    public Optional<Drug> findById(Long id) {
        String sql = "SELECT * FROM drug WHERE drug_id = ?";
        List<Drug> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public void save(Drug d) {
        String sql = "INSERT INTO drug (drug_name, strength, form) VALUES (?, ?, ?)";
        template.update(sql, d.getDrugName(), d.getStrength(), d.getForm());
    }

    public void update(Drug d) {
        String sql = "UPDATE drug SET drug_name = ?, strength = ?, form = ? WHERE drug_id = ?";
        template.update(sql, d.getDrugName(), d.getStrength(), d.getForm(), d.getDrugId());
    }

    public void deleteById(Long id) {
        String sql = "DELETE FROM drug WHERE drug_id = ?";
        template.update(sql, id);
    }

    private Drug mapRow(ResultSet rs, int rowNum) throws SQLException {
        Drug d = new Drug();
        d.setDrugId(rs.getLong("drug_id"));
        d.setDrugName(rs.getString("drug_name"));
        d.setStrength(rs.getString("strength"));
        d.setForm(rs.getString("form"));
        return d;
    }
}

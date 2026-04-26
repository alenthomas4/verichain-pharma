package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.PharmaceuticalCompany;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class PharmaceuticalCompanyRepository {

    @Autowired
    private JdbcTemplate template;

    public List<PharmaceuticalCompany> findAll() {
        String sql = "SELECT * FROM pharmaceutical_company";
        return template.query(sql, this::mapRow);
    }

    public Optional<PharmaceuticalCompany> findById(Long id) {
        String sql = "SELECT * FROM pharmaceutical_company WHERE companyid = ?";
        List<PharmaceuticalCompany> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public void save(PharmaceuticalCompany c) {
        String sql = "INSERT INTO pharmaceutical_company (companyname, headofficeaddress) VALUES (?, ?)";
        template.update(sql, c.getCompanyName(), c.getHeadOfficeAddress());
    }

    public void update(PharmaceuticalCompany c) {
        String sql = "UPDATE pharmaceutical_company SET companyname = ?, headofficeaddress = ? WHERE companyid = ?";
        template.update(sql, c.getCompanyName(), c.getHeadOfficeAddress(), c.getCompanyId());
    }

    public void deleteById(Long id) {
        String sql = "DELETE FROM pharmaceutical_company WHERE companyid = ?";
        template.update(sql, id);
    }

    private PharmaceuticalCompany mapRow(ResultSet rs, int rowNum) throws SQLException {
        PharmaceuticalCompany c = new PharmaceuticalCompany();
        c.setCompanyId(rs.getLong("companyid"));
        c.setCompanyName(rs.getString("companyname"));
        c.setHeadOfficeAddress(rs.getString("headofficeaddress"));
        return c;
    }
}

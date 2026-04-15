package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.DrugBatch;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class DrugBatchRepository {

    @Autowired
    private JdbcTemplate template;

    public List<DrugBatch> findAll() {
        String sql = "SELECT * FROM drug_batch";
        return template.query(sql, this::mapRow);
    }

    public List<DrugBatch> findByDrugId(Long drugId) {
        String sql = "SELECT * FROM drug_batch WHERE drugid = ?";
        return template.query(sql, this::mapRow, drugId);
    }

    public Optional<DrugBatch> findByBatchNoAndDrugId(String batchNo, Long drugId) {
        String sql = "SELECT * FROM drug_batch WHERE batchno = ? AND drugid = ?";
        List<DrugBatch> results = template.query(sql, this::mapRow, batchNo, drugId);
        return results.stream().findFirst();
    }

    public void save(DrugBatch b) {
        String sql = """
                INSERT INTO drug_batch (batchno, drugid, expirydate, initialqtyproduced, manufacturedate)
                VALUES (?, ?, ?, ?, ?)
                """;
        template.update(sql, b.getBatchNo(), b.getDrugId(), b.getExpiryDate(), b.getInitialQtyProduced(), b.getManufactureDate());
    }

    public void deleteByBatchNoAndDrugId(String batchNo, Long drugId) {
        String sql = "DELETE FROM drug_batch WHERE batchno = ? AND drugid = ?";
        template.update(sql, batchNo, drugId);
    }

    private DrugBatch mapRow(ResultSet rs, int rowNum) throws SQLException {
        DrugBatch b = new DrugBatch();
        b.setBatchNo(rs.getString("batchno"));
        b.setDrugId(rs.getLong("drugid"));
        b.setExpiryDate(rs.getDate("expirydate").toLocalDate());
        b.setInitialQtyProduced(rs.getInt("initialqtyproduced"));
        b.setManufactureDate(rs.getDate("manufacturedate").toLocalDate());
        return b;
    }
}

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
        String sql = "SELECT * FROM drug_batch WHERE drug_id = ?";
        return template.query(sql, this::mapRow, drugId);
    }

    public Optional<DrugBatch> findByBatchNoAndDrugId(String batchNo, Long drugId) {
        String sql = "SELECT * FROM drug_batch WHERE batch_no = ? AND drug_id = ?";
        List<DrugBatch> results = template.query(sql, this::mapRow, batchNo, drugId);
        return results.stream().findFirst();
    }

    public void save(DrugBatch b) {
        String sql = """
                INSERT INTO drug_batch (batch_no, drug_id, expiry_date, initial_qty_produced, manufacture_date)
                VALUES (?, ?, ?, ?, ?)
                """;
        template.update(sql, b.getBatchNo(), b.getDrugId(), b.getExpiryDate(), b.getInitialQtyProduced(), b.getManufactureDate());
    }

    public void deleteByBatchNoAndDrugId(String batchNo, Long drugId) {
        String sql = "DELETE FROM drug_batch WHERE batch_no = ? AND drug_id = ?";
        template.update(sql, batchNo, drugId);
    }

    private DrugBatch mapRow(ResultSet rs, int rowNum) throws SQLException {
        DrugBatch b = new DrugBatch();
        b.setBatchNo(rs.getString("batch_no"));
        b.setDrugId(rs.getLong("drug_id"));
        b.setExpiryDate(rs.getDate("expiry_date").toLocalDate());
        b.setInitialQtyProduced(rs.getInt("initial_qty_produced"));
        b.setManufactureDate(rs.getDate("manufacture_date").toLocalDate());
        return b;
    }
}

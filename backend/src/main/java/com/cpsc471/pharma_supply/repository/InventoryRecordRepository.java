package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.InventoryRecord;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class InventoryRecordRepository {

    @Autowired
    private JdbcTemplate template;

    public List<InventoryRecord> findAll() {
        String sql = "SELECT * FROM inventory_record";
        return template.query(sql, this::mapRow);
    }

    public List<InventoryRecord> findByDrugId(Long drugId) {
        String sql = "SELECT * FROM inventory_record WHERE drugid = ?";
        return template.query(sql, this::mapRow, drugId);
    }

    public Optional<InventoryRecord> findByKey(String storageLocation, Long drugId, String batchNo) {
        String sql = "SELECT * FROM inventory_record WHERE storagelocation = ? AND drugid = ? AND batchno = ?";
        List<InventoryRecord> results = template.query(sql, this::mapRow, storageLocation, drugId, batchNo);
        return results.stream().findFirst();
    }

    public void save(InventoryRecord r) {
        String sql = """
                INSERT INTO inventory_record (storagelocation, drugid, batchno, actualqty, expectedqty)
                VALUES (?, ?, ?, ?, ?)
                """;
        template.update(sql, r.getStorageLocation(), r.getDrugId(), r.getBatchNo(), r.getActualQty(), r.getExpectedQty());
    }

    public void update(InventoryRecord r) {
        String sql = """
                UPDATE inventory_record SET actualqty = ?, expectedqty = ?, lastcounttimestamp = CURRENT_TIMESTAMP
                WHERE storagelocation = ? AND drugid = ? AND batchno = ?
                """;
        template.update(sql, r.getActualQty(), r.getExpectedQty(), r.getStorageLocation(), r.getDrugId(), r.getBatchNo());
    }

    private InventoryRecord mapRow(ResultSet rs, int rowNum) throws SQLException {
        InventoryRecord r = new InventoryRecord();
        r.setStorageLocation(rs.getString("storagelocation"));
        r.setDrugId(rs.getLong("drugid"));
        r.setBatchNo(rs.getString("batchno"));
        r.setActualQty(rs.getInt("actualqty"));
        r.setExpectedQty(rs.getInt("expectedqty"));
        if (rs.getTimestamp("lastcounttimestamp") != null) {
            r.setLastCountTimestamp(rs.getTimestamp("lastcounttimestamp").toLocalDateTime());
        }
        return r;
    }
}

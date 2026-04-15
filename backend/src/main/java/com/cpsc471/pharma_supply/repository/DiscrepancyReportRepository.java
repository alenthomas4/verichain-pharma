package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.DiscrepancyReport;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class DiscrepancyReportRepository {

    @Autowired
    private JdbcTemplate template;

    public List<DiscrepancyReport> findAll() {
        String sql = "SELECT * FROM discrepancy_report ORDER BY created_timestamp DESC";
        return template.query(sql, this::mapRow);
    }

    public Optional<DiscrepancyReport> findById(Long id) {
        String sql = "SELECT * FROM discrepancy_report WHERE report_id = ?";
        List<DiscrepancyReport> results = template.query(sql, this::mapRow, id);
        return results.stream().findFirst();
    }

    public List<DiscrepancyReport> findByStatus(String status) {
        String sql = "SELECT * FROM discrepancy_report WHERE status = ?";
        return template.query(sql, this::mapRow, status);
    }

    public List<DiscrepancyReport> findByFacilityId(Long facilityId) {
        String sql = "SELECT * FROM discrepancy_report WHERE facility_id = ?";
        return template.query(sql, this::mapRow, facilityId);
    }

    public void save(DiscrepancyReport r) {
        String sql = """
                INSERT INTO discrepancy_report (facility_id, drug_id, batch_no, shipment_id, discrepancy_type, severity_level, status)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """;
        template.update(sql, r.getFacilityId(), r.getDrugId(), r.getBatchNo(), r.getShipmentId(),
                r.getDiscrepancyType(), r.getSeverityLevel(), r.getStatus());
    }

    public void updateStatus(Long reportId, String status) {
        String sql = "UPDATE discrepancy_report SET status = ? WHERE report_id = ?";
        template.update(sql, status, reportId);
    }

    public void deleteById(Long id) {
        String sql = "DELETE FROM discrepancy_report WHERE report_id = ?";
        template.update(sql, id);
    }

    private DiscrepancyReport mapRow(ResultSet rs, int rowNum) throws SQLException {
        DiscrepancyReport r = new DiscrepancyReport();
        r.setReportId(rs.getLong("report_id"));
        r.setFacilityId(rs.getLong("facility_id"));
        r.setDrugId(rs.getLong("drug_id"));
        r.setBatchNo(rs.getString("batch_no"));
        long shipmentId = rs.getLong("shipment_id");
        if (!rs.wasNull()) r.setShipmentId(shipmentId);
        r.setDiscrepancyType(rs.getString("discrepancy_type"));
        r.setSeverityLevel(rs.getString("severity_level"));
        r.setStatus(rs.getString("status"));
        if (rs.getTimestamp("created_timestamp") != null) {
            r.setCreatedTimestamp(rs.getTimestamp("created_timestamp").toLocalDateTime());
        }
        return r;
    }
}

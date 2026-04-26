package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.model.ShipmentItem;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

@Repository
public class ShipmentItemRepository {

    @Autowired
    private JdbcTemplate template;

    public List<ShipmentItem> findAll() {
        String sql = "SELECT * FROM shipment_item";
        return template.query(sql, this::mapRow);
    }

    public List<ShipmentItem> findByShipmentId(Long shipmentId) {
        String sql = "SELECT * FROM shipment_item WHERE shipmentid = ?";
        return template.query(sql, this::mapRow, shipmentId);
    }

    public void save(ShipmentItem item) {
        String sql = """
                INSERT INTO shipment_item (shipmentid, lineno, drugid, batchno, qtyshipped)
                VALUES (?, ?, ?, ?, ?)
                """;
        template.update(sql, item.getShipmentId(), item.getLineNo(), item.getDrugId(), item.getBatchNo(), item.getQtyShipped());
    }

    public void deleteByShipmentId(Long shipmentId) {
        String sql = "DELETE FROM shipment_item WHERE shipmentid = ?";
        template.update(sql, shipmentId);
    }

    private ShipmentItem mapRow(ResultSet rs, int rowNum) throws SQLException {
        ShipmentItem item = new ShipmentItem();
        item.setShipmentId(rs.getLong("shipmentid"));
        item.setLineNo(rs.getInt("lineno"));
        item.setDrugId(rs.getLong("drugid"));
        item.setBatchNo(rs.getString("batchno"));
        item.setQtyShipped(rs.getInt("qtyshipped"));
        return item;
    }
}

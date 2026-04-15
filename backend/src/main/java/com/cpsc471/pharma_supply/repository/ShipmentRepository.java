package com.cpsc471.pharma_supply.repository;

import com.cpsc471.pharma_supply.enums.Status;
import com.cpsc471.pharma_supply.model.Shipment;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class ShipmentRepository {

    @Autowired
     private JdbcTemplate template;

     public void setTemplate(JdbcTemplate t) {
         this.template =t;

     }

    public List<Shipment> findAll() {
        String sql = """
           SELECT * from shipment; 
        """;
        // .query parameters:
        // sql = string of what to fetch
        // this::mapRow is a functional interface which converts each row into a shipment = =

        return template.query(sql, this::mapRow);
    }

    public Optional<Shipment> findById(Long id) {
         String sql = """
                  SELECT * from shipment
                  WHERE shipmentid = ?
                  """;
         List<Shipment> results = template.query(sql, this::mapRow, id);
         return results.stream().findFirst();

     }

     public List<Shipment> findByStatus(Status s) {
         String sql = """
                 SELECT * from shipment
                 WHERE shipmentstatus = ?::shipment_status
                 """;

                 List<Shipment> results = template.query(sql, this::mapRow, s.name());
                 return results;
     }

     public void save(Shipment s)  {
            String sql =
          """
                  INSERT into shipment (senderfacilityid, receiverfacilityid, shipmentstatus) values (?,?,?::shipment_status);
                  """;
         template.update(sql,
                 s.getSenderFacilityId(),
                 s.getReceiverFacilityId(),
                 s.getShipmentStatus().name()
         );
     }

     // new: delete shipment by id
     public void deleteById(Long id) {
         String sql = "DELETE FROM shipment WHERE shipmentid = ?";
         template.update(sql, id);
     }



    private Shipment mapRow(ResultSet rs, int rowNum) throws SQLException {
        Shipment s = new Shipment();

        s.setShipmentId(rs.getLong("shipmentid"));
        s.setSenderFacilityId(rs.getLong("senderfacilityid"));
        s.setReceiverFacilityId(rs.getLong("receiverfacilityid"));
        s.setShipmentStatus(Status.valueOf(rs.getString("shipmentstatus")));

        if (rs.getTimestamp("shiptimestamp") != null) {
            s.setShipTimestamp(rs.getTimestamp("shiptimestamp").toLocalDateTime());
        }

        if (rs.getTimestamp("receivetimestamp") != null) {
            s.setReceiveTimestamp(rs.getTimestamp("receivetimestamp").toLocalDateTime());
        }

        // Not in SELECT * from shipment (unless these columns actually exist in shipment table)
        // s.setSenderName(...)
        // s.setReceiverName(...)

        return s;
    }




}

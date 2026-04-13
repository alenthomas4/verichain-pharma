package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.enums.Status;
import com.cpsc471.pharma_supply.model.Shipment;
import com.cpsc471.pharma_supply.service.ShipmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ShipmentController {

    @Autowired

    private ShipmentService service;

    @GetMapping("/shipments")
    public ResponseEntity<List<Shipment>> getAllProducts() {
        List<Shipment> shipments =  service.getAllShipments();
        return ResponseEntity.ok(shipments);

    }

    @GetMapping("/shipments/{id}")
    public ResponseEntity<Shipment>getShipmentById(@PathVariable("id") Long id) {
        return service.getShipmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());

    }

    @GetMapping("/shipments/status/{status}")
    public ResponseEntity<List<Shipment>>getShipmentByStatus(@PathVariable("status")Status status) {
        List<Shipment> shipments = service.getShipmentByStatus(status);
        return ResponseEntity.ok(shipments);
    }

    @PostMapping(path = "/shipments",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Shipment> createShipment(@RequestBody Shipment shipment) {
        service.createShipment(shipment);
        return ResponseEntity.status(HttpStatus.CREATED).body(shipment);
    }

    @DeleteMapping("/shipments/{id}")
    public ResponseEntity<Void> deleteShipment(@PathVariable("id") Long id) {
        boolean deleted = service.deleteShipment(id);
        if (deleted) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }




}

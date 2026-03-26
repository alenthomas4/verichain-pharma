package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.Shipment;
import com.cpsc471.pharma_supply.service.ShipmentService;
import org.apache.coyote.Response;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.Optional;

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

    @PostMapping(path = "/shipments",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Shipment> createShipment(@RequestBody Shipment shipment) {
        service.createShipment(shipment);
        return ResponseEntity.status(HttpStatus.CREATED).body(shipment);
    }






}

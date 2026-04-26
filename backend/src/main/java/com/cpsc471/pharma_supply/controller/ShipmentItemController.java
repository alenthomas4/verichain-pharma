package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.ShipmentItem;
import com.cpsc471.pharma_supply.service.ShipmentItemService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ShipmentItemController {

    @Autowired
    private ShipmentItemService service;

    @GetMapping("/shipment-items")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ShipmentItem>> getAllItems() {
        return ResponseEntity.ok(service.getAllItems());
    }

    @GetMapping("/shipment-items/shipment/{shipmentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ShipmentItem>> getItemsByShipmentId(
            @PathVariable("shipmentId") Long shipmentId) {
        return ResponseEntity.ok(service.getItemsByShipmentId(shipmentId));
    }

    @PostMapping(path = "/shipment-items",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST', 'MANUFACTURER')")
    public ResponseEntity<ShipmentItem> createItem(@RequestBody ShipmentItem item) {
        service.createItem(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(item);
    }

    @DeleteMapping("/shipment-items/shipment/{shipmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteItemsByShipmentId(
            @PathVariable("shipmentId") Long shipmentId) {
        service.deleteItemsByShipmentId(shipmentId);
        return ResponseEntity.noContent().build();
    }
}

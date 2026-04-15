package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.InventoryRecord;
import com.cpsc471.pharma_supply.service.InventoryRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class InventoryRecordController {

    @Autowired
    private InventoryRecordService service;

    @GetMapping("/inventory")
    public ResponseEntity<List<InventoryRecord>> getAllRecords() {
        return ResponseEntity.ok(service.getAllRecords());
    }

    @GetMapping("/inventory/drug/{drugId}")
    public ResponseEntity<List<InventoryRecord>> getRecordsByDrugId(@PathVariable("drugId") Long drugId) {
        return ResponseEntity.ok(service.getRecordsByDrugId(drugId));
    }

    @GetMapping("/inventory/{storageLocation}/drug/{drugId}/batch/{batchNo}")
    public ResponseEntity<InventoryRecord> getRecord(@PathVariable("storageLocation") String storageLocation,
                                                      @PathVariable("drugId") Long drugId,
                                                      @PathVariable("batchNo") String batchNo) {
        return service.getRecord(storageLocation, drugId, batchNo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(path = "/inventory",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<InventoryRecord> createRecord(@RequestBody InventoryRecord record) {
        service.createRecord(record);
        return ResponseEntity.status(HttpStatus.CREATED).body(record);
    }

    @PutMapping(path = "/inventory",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<InventoryRecord> updateRecord(@RequestBody InventoryRecord record) {
        service.updateRecord(record);
        return ResponseEntity.ok(record);
    }
}

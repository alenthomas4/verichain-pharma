package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.DrugBatch;
import com.cpsc471.pharma_supply.service.DrugBatchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DrugBatchController {

    @Autowired
    private DrugBatchService service;

    @GetMapping("/drug-batches")
    public ResponseEntity<List<DrugBatch>> getAllBatches() {
        return ResponseEntity.ok(service.getAllBatches());
    }

    @GetMapping("/drug-batches/drug/{drugId}")
    public ResponseEntity<List<DrugBatch>> getBatchesByDrugId(@PathVariable("drugId") Long drugId) {
        return ResponseEntity.ok(service.getBatchesByDrugId(drugId));
    }

    @GetMapping("/drug-batches/{batchNo}/drug/{drugId}")
    public ResponseEntity<DrugBatch> getBatch(@PathVariable("batchNo") String batchNo,
                                               @PathVariable("drugId") Long drugId) {
        return service.getBatch(batchNo, drugId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(path = "/drug-batches",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DrugBatch> createBatch(@RequestBody DrugBatch batch) {
        service.createBatch(batch);
        return ResponseEntity.status(HttpStatus.CREATED).body(batch);
    }

    @DeleteMapping("/drug-batches/{batchNo}/drug/{drugId}")
    public ResponseEntity<Void> deleteBatch(@PathVariable("batchNo") String batchNo,
                                             @PathVariable("drugId") Long drugId) {
        service.deleteBatch(batchNo, drugId);
        return ResponseEntity.noContent().build();
    }
}

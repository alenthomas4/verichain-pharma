package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.Drug;
import com.cpsc471.pharma_supply.service.DrugService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DrugController {

    @Autowired
    private DrugService service;

    @GetMapping("/drugs")
    public ResponseEntity<List<Drug>> getAllDrugs() {
        return ResponseEntity.ok(service.getAllDrugs());
    }

    @GetMapping("/drugs/{id}")
    public ResponseEntity<Drug> getDrugById(@PathVariable("id") Long id) {
        return service.getDrugById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(path = "/drugs",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Drug> createDrug(@RequestBody Drug drug) {
        service.createDrug(drug);
        return ResponseEntity.status(HttpStatus.CREATED).body(drug);
    }

    @PutMapping(path = "/drugs/{id}",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Drug> updateDrug(@PathVariable("id") Long id, @RequestBody Drug drug) {
        drug.setDrugId(id);
        service.updateDrug(drug);
        return ResponseEntity.ok(drug);
    }

    @DeleteMapping("/drugs/{id}")
    public ResponseEntity<Void> deleteDrug(@PathVariable("id") Long id) {
        service.deleteDrug(id);
        return ResponseEntity.noContent().build();
    }
}

package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.Facility;
import com.cpsc471.pharma_supply.service.FacilityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class FacilityController {

    @Autowired
    private FacilityService service;

    @GetMapping("/facilities")
    public ResponseEntity<List<Facility>> getAllFacilities() {
        return ResponseEntity.ok(service.getAllFacilities());
    }

    @GetMapping("/facilities/{id}")
    public ResponseEntity<Facility> getFacilityById(@PathVariable("id") Long id) {
        return service.getFacilityById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/facilities/type/{type}")
    public ResponseEntity<List<Facility>> getFacilitiesByType(@PathVariable("type") String type) {
        return ResponseEntity.ok(service.getFacilitiesByType(type));
    }

    @PostMapping(path = "/facilities",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Facility> createFacility(@RequestBody Facility facility) {
        service.createFacility(facility);
        return ResponseEntity.status(HttpStatus.CREATED).body(facility);
    }

    @PutMapping(path = "/facilities/{id}",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Facility> updateFacility(@PathVariable("id") Long id, @RequestBody Facility facility) {
        facility.setFacilityId(id);
        service.updateFacility(facility);
        return ResponseEntity.ok(facility);
    }

    @DeleteMapping("/facilities/{id}")
    public ResponseEntity<Void> deleteFacility(@PathVariable("id") Long id) {
        service.deleteFacility(id);
        return ResponseEntity.noContent().build();
    }
}

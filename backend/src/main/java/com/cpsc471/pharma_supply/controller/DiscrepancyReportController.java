package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.DiscrepancyReport;
import com.cpsc471.pharma_supply.service.DiscrepancyReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DiscrepancyReportController {

    @Autowired
    private DiscrepancyReportService service;

    @GetMapping("/discrepancy-reports")
    public ResponseEntity<List<DiscrepancyReport>> getAllReports() {
        return ResponseEntity.ok(service.getAllReports());
    }

    @GetMapping("/discrepancy-reports/{id}")
    public ResponseEntity<DiscrepancyReport> getReportById(@PathVariable("id") Long id) {
        return service.getReportById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/discrepancy-reports/status/{status}")
    public ResponseEntity<List<DiscrepancyReport>> getReportsByStatus(@PathVariable("status") String status) {
        return ResponseEntity.ok(service.getReportsByStatus(status));
    }

    @GetMapping("/discrepancy-reports/facility/{facilityId}")
    public ResponseEntity<List<DiscrepancyReport>> getReportsByFacilityId(@PathVariable("facilityId") Long facilityId) {
        return ResponseEntity.ok(service.getReportsByFacilityId(facilityId));
    }

    @PostMapping(path = "/discrepancy-reports",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DiscrepancyReport> createReport(@RequestBody DiscrepancyReport report) {
        service.createReport(report);
        return ResponseEntity.status(HttpStatus.CREATED).body(report);
    }

    @PatchMapping("/discrepancy-reports/{id}/resolve")
    public ResponseEntity<Void> resolveReport(@PathVariable("id") Long id) {
        service.resolveReport(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/discrepancy-reports/{id}")
    public ResponseEntity<Void> deleteReport(@PathVariable("id") Long id) {
        service.deleteReport(id);
        return ResponseEntity.noContent().build();
    }
}

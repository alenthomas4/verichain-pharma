package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.PharmaceuticalCompany;
import com.cpsc471.pharma_supply.service.PharmaceuticalCompanyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PharmaceuticalCompanyController {

    @Autowired
    private PharmaceuticalCompanyService service;

    @GetMapping("/companies")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANUFACTURER', 'AUDITOR')")
    public ResponseEntity<List<PharmaceuticalCompany>> getAllCompanies() {
        return ResponseEntity.ok(service.getAllCompanies());
    }

    @GetMapping("/companies/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANUFACTURER', 'AUDITOR')")
    public ResponseEntity<PharmaceuticalCompany> getCompanyById(@PathVariable("id") Long id) {
        return service.getCompanyById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(path = "/companies",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PharmaceuticalCompany> createCompany(
            @RequestBody PharmaceuticalCompany company) {
        service.createCompany(company);
        return ResponseEntity.status(HttpStatus.CREATED).body(company);
    }

    @PutMapping(path = "/companies/{id}",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PharmaceuticalCompany> updateCompany(
            @PathVariable("id") Long id, @RequestBody PharmaceuticalCompany company) {
        company.setCompanyId(id);
        service.updateCompany(company);
        return ResponseEntity.ok(company);
    }

    @DeleteMapping("/companies/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCompany(@PathVariable("id") Long id) {
        service.deleteCompany(id);
        return ResponseEntity.noContent().build();
    }
}

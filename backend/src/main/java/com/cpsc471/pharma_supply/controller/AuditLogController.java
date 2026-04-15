package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.model.AuditLog;
import com.cpsc471.pharma_supply.service.AuditLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AuditLogController {

    @Autowired
    private AuditLogService service;

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLog>> getAllLogs() {
        return ResponseEntity.ok(service.getAllLogs());
    }

    @GetMapping("/audit-logs/{id}")
    public ResponseEntity<AuditLog> getLogById(@PathVariable("id") Long id) {
        return service.getLogById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/audit-logs/user/{userId}")
    public ResponseEntity<List<AuditLog>> getLogsByUserId(@PathVariable("userId") Long userId) {
        return ResponseEntity.ok(service.getLogsByUserId(userId));
    }

    @PostMapping(path = "/audit-logs",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AuditLog> createLog(@RequestBody AuditLog log) {
        service.createLog(log);
        return ResponseEntity.status(HttpStatus.CREATED).body(log);
    }
}

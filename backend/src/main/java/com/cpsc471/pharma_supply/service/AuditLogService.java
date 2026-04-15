package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.AuditLog;
import com.cpsc471.pharma_supply.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AuditLogService {

    private final AuditLogRepository repo;

    public AuditLogService(AuditLogRepository repo) {
        this.repo = repo;
    }

    public List<AuditLog> getAllLogs() {
        return repo.findAll();
    }

    public Optional<AuditLog> getLogById(Long id) {
        return repo.findById(id);
    }

    public List<AuditLog> getLogsByUserId(Long userId) {
        return repo.findByUserId(userId);
    }

    public void createLog(AuditLog log) {
        repo.save(log);
    }
}

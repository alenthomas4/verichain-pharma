package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.DiscrepancyReport;
import com.cpsc471.pharma_supply.repository.DiscrepancyReportRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DiscrepancyReportService {

    private final DiscrepancyReportRepository repo;

    public DiscrepancyReportService(DiscrepancyReportRepository repo) {
        this.repo = repo;
    }

    public List<DiscrepancyReport> getAllReports() {
        return repo.findAll();
    }

    public Optional<DiscrepancyReport> getReportById(Long id) {
        return repo.findById(id);
    }

    public List<DiscrepancyReport> getReportsByStatus(String status) {
        return repo.findByStatus(status);
    }

    public List<DiscrepancyReport> getReportsByFacilityId(Long facilityId) {
        return repo.findByFacilityId(facilityId);
    }

    public void createReport(DiscrepancyReport r) {
        repo.save(r);
    }

    public void resolveReport(Long id) {
        repo.updateStatus(id, "Resolved");
    }

    public void deleteReport(Long id) {
        repo.deleteById(id);
    }
}

package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.DrugBatch;
import com.cpsc471.pharma_supply.repository.DrugBatchRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DrugBatchService {

    private final DrugBatchRepository repo;

    public DrugBatchService(DrugBatchRepository repo) {
        this.repo = repo;
    }

    public List<DrugBatch> getAllBatches() {
        return repo.findAll();
    }

    public List<DrugBatch> getBatchesByDrugId(Long drugId) {
        return repo.findByDrugId(drugId);
    }

    public Optional<DrugBatch> getBatch(String batchNo, Long drugId) {
        return repo.findByBatchNoAndDrugId(batchNo, drugId);
    }

    public void createBatch(DrugBatch b) {
        repo.save(b);
    }

    public void deleteBatch(String batchNo, Long drugId) {
        repo.deleteByBatchNoAndDrugId(batchNo, drugId);
    }
}

package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.InventoryRecord;
import com.cpsc471.pharma_supply.repository.InventoryRecordRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class InventoryRecordService {

    private final InventoryRecordRepository repo;

    public InventoryRecordService(InventoryRecordRepository repo) {
        this.repo = repo;
    }

    public List<InventoryRecord> getAllRecords() {
        return repo.findAll();
    }

    public List<InventoryRecord> getRecordsByDrugId(Long drugId) {
        return repo.findByDrugId(drugId);
    }

    public Optional<InventoryRecord> getRecord(String storageLocation, Long drugId, String batchNo) {
        return repo.findByKey(storageLocation, drugId, batchNo);
    }

    public void createRecord(InventoryRecord r) {
        repo.save(r);
    }

    public void updateRecord(InventoryRecord r) {
        repo.update(r);
    }
}

package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.Drug;
import com.cpsc471.pharma_supply.repository.DrugRepostory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DrugService {

    private final DrugRepostory repo;

    public DrugService(DrugRepostory repo) {
        this.repo = repo;
    }

    public List<Drug> getAllDrugs() {
        return repo.findAll();
    }

    public Optional<Drug> getDrugById(Long id) {
        return repo.findById(id);
    }

    public void createDrug(Drug d) {
        repo.save(d);
    }

    public void updateDrug(Drug d) {
        repo.update(d);
    }

    public void deleteDrug(Long id) {
        repo.deleteById(id);
    }
}

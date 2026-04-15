package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.Facility;
import com.cpsc471.pharma_supply.repository.FacilityRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class FacilityService {

    private final FacilityRepository repo;

    public FacilityService(FacilityRepository repo) {
        this.repo = repo;
    }

    public List<Facility> getAllFacilities() {
        return repo.findAll();
    }

    public Optional<Facility> getFacilityById(Long id) {
        return repo.findById(id);
    }

    public List<Facility> getFacilitiesByType(String type) {
        return repo.findByType(type);
    }

    public void createFacility(Facility f) {
        repo.save(f);
    }

    public void updateFacility(Facility f) {
        repo.update(f);
    }

    public void deleteFacility(Long id) {
        repo.deleteById(id);
    }
}

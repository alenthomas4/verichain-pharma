package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.PharmaceuticalCompany;
import com.cpsc471.pharma_supply.repository.PharmaceuticalCompanyRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PharmaceuticalCompanyService {

    private final PharmaceuticalCompanyRepository repo;

    public PharmaceuticalCompanyService(PharmaceuticalCompanyRepository repo) {
        this.repo = repo;
    }

    public List<PharmaceuticalCompany> getAllCompanies() {
        return repo.findAll();
    }

    public Optional<PharmaceuticalCompany> getCompanyById(Long id) {
        return repo.findById(id);
    }

    public void createCompany(PharmaceuticalCompany c) {
        repo.save(c);
    }

    public void updateCompany(PharmaceuticalCompany c) {
        repo.update(c);
    }

    public void deleteCompany(Long id) {
        repo.deleteById(id);
    }
}

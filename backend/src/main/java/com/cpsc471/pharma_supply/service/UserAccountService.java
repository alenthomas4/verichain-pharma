package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.UserAccount;
import com.cpsc471.pharma_supply.repository.UserAccountRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserAccountService {

    private final UserAccountRepository repo;

    public UserAccountService(UserAccountRepository repo) {
        this.repo = repo;
    }

    public List<UserAccount> getAllUsers() {
        return repo.findAll();
    }

    public Optional<UserAccount> getUserById(Long id) {
        return repo.findById(id);
    }

    public Optional<UserAccount> getUserByEmail(String email) {
        return repo.findByEmail(email);
    }

    public List<UserAccount> getUsersByFacilityId(Long facilityId) {
        return repo.findByFacilityId(facilityId);
    }

    public void createUser(UserAccount u) {
        repo.save(u);
    }

    public void updateUser(UserAccount u) {
        repo.update(u);
    }

    public void deleteUser(Long id) {
        repo.deleteById(id);
    }
}

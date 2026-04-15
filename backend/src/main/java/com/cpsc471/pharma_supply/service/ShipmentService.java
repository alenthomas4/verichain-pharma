package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.enums.Status;
import com.cpsc471.pharma_supply.model.Shipment;
import com.cpsc471.pharma_supply.repository.ShipmentRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ShipmentService {
    private final ShipmentRepository repo;

    public ShipmentService(ShipmentRepository repo) {
        this.repo = repo;
    }

    public List<Shipment> getAllShipments() {
        return repo.findAll();
    }

    public Optional<Shipment> getShipmentById(Long id) {
        return repo.findById(id);
    }

    public List<Shipment> getShipmentByStatus(Status s) {
        return repo.findByStatus(s);
    }

    public void createShipment(Shipment s) {
      repo.save(s);
    }

    // new: delete shipment by id
    public boolean deleteShipment(Long id) {
        Optional<Shipment> maybe = repo.findById(id);
        if (maybe.isPresent()) {
            repo.deleteById(id);
            return true;
        }
        return false;
    }
}

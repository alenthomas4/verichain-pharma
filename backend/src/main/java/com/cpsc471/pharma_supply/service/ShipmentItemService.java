package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.model.ShipmentItem;
import com.cpsc471.pharma_supply.repository.ShipmentItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ShipmentItemService {

    private final ShipmentItemRepository repo;

    public ShipmentItemService(ShipmentItemRepository repo) {
        this.repo = repo;
    }

    public List<ShipmentItem> getAllItems() {
        return repo.findAll();
    }

    public List<ShipmentItem> getItemsByShipmentId(Long shipmentId) {
        return repo.findByShipmentId(shipmentId);
    }

    public void createItem(ShipmentItem item) {
        repo.save(item);
    }

    public void deleteItemsByShipmentId(Long shipmentId) {
        repo.deleteByShipmentId(shipmentId);
    }
}

package com.cpsc471.pharma_supply.model;

import java.time.LocalDateTime;

public class InventoryRecord {

    private String storageLocation;
    private Long drugId;
    private String batchNo;
    private int actualQty;
    private int expectedQty;
    private LocalDateTime lastCountTimestamp;

    public InventoryRecord() {}

    public String getStorageLocation() { return storageLocation; }
    public void setStorageLocation(String storageLocation) { this.storageLocation = storageLocation; }

    public Long getDrugId() { return drugId; }
    public void setDrugId(Long drugId) { this.drugId = drugId; }

    public String getBatchNo() { return batchNo; }
    public void setBatchNo(String batchNo) { this.batchNo = batchNo; }

    public int getActualQty() { return actualQty; }
    public void setActualQty(int actualQty) { this.actualQty = actualQty; }

    public int getExpectedQty() { return expectedQty; }
    public void setExpectedQty(int expectedQty) { this.expectedQty = expectedQty; }

    public LocalDateTime getLastCountTimestamp() { return lastCountTimestamp; }
    public void setLastCountTimestamp(LocalDateTime lastCountTimestamp) { this.lastCountTimestamp = lastCountTimestamp; }
}

package com.cpsc471.pharma_supply.model;

import java.time.LocalDate;

public class DrugBatch {

    private String batchNo;
    private Long drugId;
    private LocalDate expiryDate;
    private int initialQtyProduced;
    private LocalDate manufactureDate;

    public DrugBatch() {}

    public String getBatchNo() { return batchNo; }
    public void setBatchNo(String batchNo) { this.batchNo = batchNo; }

    public Long getDrugId() { return drugId; }
    public void setDrugId(Long drugId) { this.drugId = drugId; }

    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }

    public int getInitialQtyProduced() { return initialQtyProduced; }
    public void setInitialQtyProduced(int initialQtyProduced) { this.initialQtyProduced = initialQtyProduced; }

    public LocalDate getManufactureDate() { return manufactureDate; }
    public void setManufactureDate(LocalDate manufactureDate) { this.manufactureDate = manufactureDate; }
}

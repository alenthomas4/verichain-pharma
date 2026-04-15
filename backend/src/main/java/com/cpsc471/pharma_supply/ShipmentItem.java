 package com.cpsc471.pharma_supply.model;

public class ShipmentItem {

    private Long shipmentId;
    private int lineNo;
    private Long drugId;
    private String batchNo;
    private int qtyShipped;

    public ShipmentItem() {}

    public Long getShipmentId() { return shipmentId; }
    public void setShipmentId(Long shipmentId) { this.shipmentId = shipmentId; }

    public int getLineNo() { return lineNo; }
    public void setLineNo(int lineNo) { this.lineNo = lineNo; }

    public Long getDrugId() { return drugId; }
    public void setDrugId(Long drugId) { this.drugId = drugId; }

    public String getBatchNo() { return batchNo; }
    public void setBatchNo(String batchNo) { this.batchNo = batchNo; }

    public int getQtyShipped() { return qtyShipped; }
    public void setQtyShipped(int qtyShipped) { this.qtyShipped = qtyShipped; }
}
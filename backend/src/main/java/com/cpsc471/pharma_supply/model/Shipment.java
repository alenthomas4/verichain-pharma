package com.cpsc471.pharma_supply.model;

import java.time.LocalDateTime;

public class Shipment {

    private Long shipmentId;
    private Long senderFacilityId;
    private Long receiverFacilityId;
    private String shipmentStatus;
    private LocalDateTime shipTimestamp;
    private LocalDateTime receiveTimestamp;
    private String senderName;
    private String receiverName;

    public Shipment() {
    }

    public Long getShipmentId() {
        return shipmentId;
    }

    public void setShipmentId(Long shipmentId) {
        this.shipmentId = shipmentId;
    }

    public Long getSenderFacilityId() {
        return senderFacilityId;
    }

    public void setSenderFacilityId(Long senderFacilityId) {
        this.senderFacilityId = senderFacilityId;
    }

    public Long getReceiverFacilityId() {
        return receiverFacilityId;
    }

    public void setReceiverFacilityId(Long receiverFacilityId) {
        this.receiverFacilityId = receiverFacilityId;
    }

    public String getShipmentStatus() {
        return shipmentStatus;
    }

    public void setShipmentStatus(String shipmentStatus) {
        this.shipmentStatus = shipmentStatus;
    }

    public LocalDateTime getShipTimestamp() {
        return shipTimestamp;
    }

    public void setShipTimestamp(LocalDateTime shipTimestamp) {
        this.shipTimestamp = shipTimestamp;
    }

    public LocalDateTime getReceiveTimestamp() {
        return receiveTimestamp;
    }

    public void setReceiveTimestamp(LocalDateTime receiveTimestamp) {
        this.receiveTimestamp = receiveTimestamp;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getReceiverName() {
        return receiverName;
    }

    public void setReceiverName(String receiverName) {
        this.receiverName = receiverName;
    }
}

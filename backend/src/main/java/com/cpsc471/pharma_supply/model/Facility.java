package com.cpsc471.pharma_supply.model;

public class Facility {

    private Long facilityId;
    private Long pCompanyId;
    private String name;
    private String address;
    private String type;

    public Facility() {}

    public Long getFacilityId() { return facilityId; }
    public void setFacilityId(Long facilityId) { this.facilityId = facilityId; }

    public Long getPCompanyId() { return pCompanyId; }
    public void setPCompanyId(Long pCompanyId) { this.pCompanyId = pCompanyId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
}

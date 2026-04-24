package com.cpsc471.pharma_supply.model;

public class PharmaceuticalCompany {

    private Long companyId;
    private String companyName;
    private String headOfficeAddress;

    public PharmaceuticalCompany() {}

    public Long getCompanyId() { return companyId; }
    public void setCompanyId(Long companyId) { this.companyId = companyId; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getHeadOfficeAddress() { return headOfficeAddress; }
    public void setHeadOfficeAddress(String headOfficeAddress) { this.headOfficeAddress = headOfficeAddress; }
}

package com.cpsc471.pharma_supply.dto;

import java.util.List;

/** Returned by GET /api/auth/me. Never exposes password fields. */
public class MeResponse {

    private Long userId;
    private String username;
    private String fullName;
    private String email;
    private List<String> roles;
    private Long facilityId;
    private String accountStatus;

    public MeResponse() {}

    public Long getUserId()   { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail()  { return email; }
    public void setEmail(String email) { this.email = email; }

    public List<String> getRoles() { return roles; }
    public void setRoles(List<String> roles) { this.roles = roles; }

    public Long getFacilityId() { return facilityId; }
    public void setFacilityId(Long facilityId) { this.facilityId = facilityId; }

    public String getAccountStatus() { return accountStatus; }
    public void setAccountStatus(String accountStatus) { this.accountStatus = accountStatus; }
}

package com.cpsc471.pharma_supply.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Admin-only request body for creating a new user account. */
public class RegisterRequest {

    @NotBlank(message = "username is required")
    @Size(min = 3, max = 50, message = "username must be 3–50 characters")
    @Pattern(regexp = "^[a-zA-Z0-9._-]+$",
             message = "username may only contain letters, digits, '.', '_', '-'")
    private String username;

    @NotBlank(message = "fullName is required")
    @Size(max = 255)
    private String fullName;

    @NotBlank(message = "email is required")
    @Email(message = "email must be a valid address")
    private String email;

    @NotBlank(message = "password is required")
    @Size(min = 8, message = "password must be at least 8 characters")
    private String password;

    /** Role name: ADMIN | PHARMACIST | MANUFACTURER | AUDITOR */
    @NotBlank(message = "role is required")
    @Pattern(regexp = "^(ADMIN|PHARMACIST|MANUFACTURER|AUDITOR)$",
             message = "role must be one of: ADMIN, PHARMACIST, MANUFACTURER, AUDITOR")
    private String role;

    /** Optional — required for PHARMACIST and MANUFACTURER */
    private Long facilityId;

    public RegisterRequest() {}

    public String getUsername()  { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getFullName()  { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail()     { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword()  { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRole()      { return role; }
    public void setRole(String role) { this.role = role; }

    public Long getFacilityId()  { return facilityId; }
    public void setFacilityId(Long facilityId) { this.facilityId = facilityId; }
}

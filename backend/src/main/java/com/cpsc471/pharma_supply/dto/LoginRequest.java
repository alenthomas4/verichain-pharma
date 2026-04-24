package com.cpsc471.pharma_supply.dto;

import jakarta.validation.constraints.NotBlank;

/** Accepts login by username OR email. */
public class LoginRequest {

    @NotBlank(message = "usernameOrEmail is required")
    private String usernameOrEmail;

    @NotBlank(message = "password is required")
    private String password;

    public LoginRequest() {}

    public String getUsernameOrEmail() { return usernameOrEmail; }
    public void setUsernameOrEmail(String usernameOrEmail) {
        this.usernameOrEmail = usernameOrEmail;
    }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}

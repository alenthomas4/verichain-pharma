package com.cpsc471.pharma_supply.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;

/**
 * Lightweight principal populated from JWT claims and stored in the
 * SecurityContext for the duration of a request.
 *
 * Not persisted — reconstructed on every authenticated request.
 */
public class UserPrincipal implements UserDetails {

    private final Long userId;
    private final String username;
    private final String password;
    private final Long facilityId;  // null for ADMIN
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(Long userId, String username, String password,
                         Long facilityId,
                         Collection<? extends GrantedAuthority> authorities) {
        this.userId     = userId;
        this.username   = username;
        this.password = password;
        this.facilityId = facilityId;
        this.authorities = authorities;
    }

    public Long getUserId()    { return userId; }
    public Long getFacilityId() { return facilityId; }

    // ── UserDetails ──────────────────────────────────────────────────────────

    @Override public String getUsername() { return username; }
    @Override public String getPassword() { return password; }   // not stored here
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public boolean isAccountNonExpired()  { return true; }
    @Override public boolean isAccountNonLocked()   { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled()            { return true; }
}

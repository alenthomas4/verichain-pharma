package com.cpsc471.pharma_supply.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/**
 * Helper used in {@code @PreAuthorize} SpEL expressions to enforce
 * facility-level scoping.
 *
 * Usage in a controller method:
 * <pre>
 *   @PreAuthorize("hasRole('ADMIN') or @facilityScopeService.canAccess(#facilityId)")
 * </pre>
 *
 * ADMINs bypass all facility checks.
 * All other roles can only access resources that belong to their assigned facility.
 */
@Service("facilityScopeService")
public class FacilityScopeService {

    /**
     * Returns {@code true} when the current principal is allowed to interact
     * with the given {@code facilityId}.
     */
    public boolean canAccess(Long facilityId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }
        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (isAdmin) return true;

        Long userFacility = principal.getFacilityId();
        return userFacility != null && userFacility.equals(facilityId);
    }

    /**
     * Returns the currently-authenticated user's facility ID, or {@code null}
     * for ADMIN principals (who are not scoped to any single facility).
     */
    public Long currentFacilityId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return null;
        }
        return principal.getFacilityId();
    }

    /**
     * Returns the currently-authenticated user's ID.
     */
    public Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return null;
        }
        return principal.getUserId();
    }
}

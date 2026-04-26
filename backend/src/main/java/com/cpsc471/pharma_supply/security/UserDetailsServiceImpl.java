package com.cpsc471.pharma_supply.security;

import com.cpsc471.pharma_supply.model.UserAccount;
import com.cpsc471.pharma_supply.repository.RoleRepository;
import com.cpsc471.pharma_supply.repository.UserAccountRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Spring Security {@link UserDetailsService} backed by the database.
 *
 * Used by the {@link org.springframework.security.authentication.AuthenticationManager}
 * during programmatic authentication (e.g. in {@code AuthService.login()}).
 * The JWT filter does NOT call this service — it reconstructs identity directly
 * from token claims to keep the hot path database-free.
 */
@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserAccountRepository userAccountRepository;
    private final RoleRepository roleRepository;

    public UserDetailsServiceImpl(UserAccountRepository userAccountRepository,
                                  RoleRepository roleRepository) {
        this.userAccountRepository = userAccountRepository;
        this.roleRepository = roleRepository;
    }

    /**
     * Loads a user by username OR email (falls back to email lookup).
     *
     * @throws UsernameNotFoundException when no matching user is found or the account is disabled
     */
    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        UserAccount user = userAccountRepository.findByUsername(usernameOrEmail)
                .or(() -> userAccountRepository.findByEmail(usernameOrEmail))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "No account found for: " + usernameOrEmail));

        if (!"Active".equalsIgnoreCase(user.getAccountStatus())) {
            throw new UsernameNotFoundException("Account is disabled: " + usernameOrEmail);
        }

        String roleName = roleRepository.findById(user.getRoleId())
                .map(r -> r.getRoleName())
                .orElse("UNKNOWN");

        List<SimpleGrantedAuthority> authorities =
                List.of(new SimpleGrantedAuthority("ROLE_" + roleName));

        /*
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getUsername())
                .password(user.getPasswordHash())
                .authorities(authorities)
                .build();
                */
        return new UserPrincipal(
        user.getUserId(),
        user.getUsername(),
        user.getPasswordHash(), // Hand the hash to Spring here
        user.getFacilityId(),
        authorities
    );       


    }
}

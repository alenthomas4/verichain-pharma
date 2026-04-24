package com.cpsc471.pharma_supply;

import com.cpsc471.pharma_supply.model.UserAccount;
import com.cpsc471.pharma_supply.repository.RoleRepository;
import com.cpsc471.pharma_supply.repository.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Runs after Spring Boot initializes (and after schema.sql + data.sql execute).
 *
 * Responsibilities:
 *   1. Replace the placeholder passwordhash values in the 3 seed users from
 *      data.sql with real BCrypt hashes.
 *   2. Insert the ADMIN seed user (not in data.sql because it has facilityid = NULL
 *      and its password must be BCrypt-hashed at runtime).
 *   3. Insert a MANUFACTURER seed user scoped to the Toronto Manufacturing Site.
 *
 * Seed credentials (change immediately in any shared environment):
 *   admin        / Admin@1234!
 *   alice        / Pharma@1234!
 *   bob          / Audit@1234!
 *   carol        / Manuf@1234!
 *   manufacturer1/ Manuf@1234!
 *
 * Because schema.sql drops and recreates all tables on every boot, this
 * initializer re-runs on every startup — idempotently.
 */
@Component
public class SeedDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedDataInitializer.class);

    private final UserAccountRepository userRepo;
    private final RoleRepository roleRepo;
    private final PasswordEncoder passwordEncoder;

    public SeedDataInitializer(UserAccountRepository userRepo,
                                RoleRepository roleRepo,
                                PasswordEncoder passwordEncoder) {
        this.userRepo        = userRepo;
        this.roleRepo        = roleRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        log.info("SeedDataInitializer: hashing seed-user passwords...");

        // ── Update existing seed users from data.sql ──────────────────────────
        updateSeedPassword(1L, "Pharma@1234!",  "alice");
        updateSeedPassword(2L, "Audit@1234!",   "bob");
        updateSeedPassword(3L, "Manuf@1234!",   "carol");

        // ── Insert ADMIN user (facilityid = NULL, roleid = 1) ─────────────────
        insertIfAbsent("admin", "Admin@1234!",
                "System Administrator", "admin@pharma.local",
                roleIdFor("ADMIN"), null);

        // ── Insert MANUFACTURER user (facilityid = 3 = Toronto Mfg Site) ──────
        insertIfAbsent("manufacturer1", "Manuf@1234!",
                "Manufacturer One", "manufacturer1@pharma.local",
                roleIdFor("MANUFACTURER"), 3L);

        log.info("SeedDataInitializer: done.");
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private void updateSeedPassword(Long userId, String plainPassword, String expectedUsername) {
        userRepo.findById(userId).ifPresent(u -> {
            if ("SEED_PLACEHOLDER".equals(u.getPasswordHash())) {
                userRepo.updatePasswordHash(userId, passwordEncoder.encode(plainPassword));
                log.info("  Hashed password for seed user '{}' (id={})",
                         expectedUsername, userId);
            }
        });
    }

    private void insertIfAbsent(String username, String plainPassword,
                                 String fullName, String email,
                                 Long roleId, Long facilityId) {
        if (userRepo.findByUsername(username).isPresent()) return;

        UserAccount u = new UserAccount();
        u.setUsername(username);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(plainPassword));
        u.setRoleId(roleId);
        u.setFacilityId(facilityId);
        u.setAccountStatus("Active");
        userRepo.save(u);
        log.info("  Inserted seed user '{}' with role id={}", username, roleId);
    }

    private Long roleIdFor(String roleName) {
        return roleRepo.findByName(roleName)
                .map(r -> r.getRoleId())
                .orElseThrow(() -> new IllegalStateException(
                        "Role not found in seed data: " + roleName));
    }
}

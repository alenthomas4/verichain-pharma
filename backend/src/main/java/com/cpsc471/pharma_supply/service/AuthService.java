package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.dto.LoginRequest;
import com.cpsc471.pharma_supply.dto.LoginResponse;
import com.cpsc471.pharma_supply.dto.MeResponse;
import com.cpsc471.pharma_supply.dto.RegisterRequest;
import com.cpsc471.pharma_supply.model.RefreshToken;
import com.cpsc471.pharma_supply.model.Role;
import com.cpsc471.pharma_supply.model.UserAccount;
import com.cpsc471.pharma_supply.repository.RefreshTokenRepository;
import com.cpsc471.pharma_supply.repository.RoleRepository;
import com.cpsc471.pharma_supply.repository.UserAccountRepository;
import com.cpsc471.pharma_supply.security.JwtProperties;
import com.cpsc471.pharma_supply.security.JwtTokenProvider;
import com.cpsc471.pharma_supply.security.LoginAttemptService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Core authentication business logic: login, token refresh, logout, register, and /me.
 */
@Service
public class AuthService {

    private final UserAccountRepository userRepo;
    private final RoleRepository roleRepo;
    private final RefreshTokenRepository refreshTokenRepo;
    private final JwtTokenProvider jwtTokenProvider;
    private final JwtProperties jwtProperties;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttemptService;

    public AuthService(UserAccountRepository userRepo,
                       RoleRepository roleRepo,
                       RefreshTokenRepository refreshTokenRepo,
                       JwtTokenProvider jwtTokenProvider,
                       JwtProperties jwtProperties,
                       PasswordEncoder passwordEncoder,
                       LoginAttemptService loginAttemptService) {
        this.userRepo           = userRepo;
        this.roleRepo           = roleRepo;
        this.refreshTokenRepo   = refreshTokenRepo;
        this.jwtTokenProvider   = jwtTokenProvider;
        this.jwtProperties      = jwtProperties;
        this.passwordEncoder    = passwordEncoder;
        this.loginAttemptService = loginAttemptService;
    }

    // ── Login ─────────────────────────────────────────────────────────────────

    /**
     * Authenticates a user and returns an access token plus a raw refresh token
     * (the refresh token is returned to the controller for cookie placement —
     * only its SHA-256 hash is persisted).
     *
     * @return two-element array: [0] = LoginResponse, [1] = raw refresh token String
     */
    public Object[] login(LoginRequest req, String clientIp) {
        String key = clientIp + ":" + req.getUsernameOrEmail();

        if (loginAttemptService.isBlocked(key)) {
            throw new LockedException("Too many failed login attempts. Try again in 15 minutes.");
        }

        UserAccount user = userRepo.findByUsername(req.getUsernameOrEmail())
                .or(() -> userRepo.findByEmail(req.getUsernameOrEmail()))
                .orElseThrow(() -> {
                    loginAttemptService.recordFailure(key);
                    return new BadCredentialsException("Invalid credentials");
                });

        if (!"Active".equalsIgnoreCase(user.getAccountStatus())) {
            throw new DisabledException("Account is disabled");
        }

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            loginAttemptService.recordFailure(key);
            throw new BadCredentialsException("Invalid credentials");
        }

        loginAttemptService.recordSuccess(key);

        String roleName = roleRepo.findById(user.getRoleId())
                .map(Role::getRoleName)
                .orElse("UNKNOWN");

        String accessToken   = jwtTokenProvider.generateAccessToken(
                user.getUserId(), user.getUsername(), List.of(roleName), user.getFacilityId());
        String rawRefresh    = issueRefreshToken(user.getUserId(), null);
        long   expiresInSecs = jwtProperties.getAccessTokenExpiryMs() / 1000;

        return new Object[]{new LoginResponse(accessToken, expiresInSecs), rawRefresh};
    }

    // ── Refresh ───────────────────────────────────────────────────────────────

    /**
     * Validates a refresh token, rotates it, and returns a new access + refresh token.
     *
     * @return two-element array: [0] = LoginResponse, [1] = new raw refresh token String
     */
    public Object[] refresh(String rawToken) {
        String hash = sha256Hex(rawToken);
        RefreshToken stored = refreshTokenRepo.findByTokenHash(hash)
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));

        if (stored.isRevoked()) {
            // Token reuse detected — revoke the whole family (possible theft)
            refreshTokenRepo.revokeFamily(stored.getTokenFamily());
            throw new BadCredentialsException("Refresh token reuse detected. Please log in again.");
        }

        if (stored.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepo.revokeByTokenHash(hash);
            throw new BadCredentialsException("Refresh token has expired");
        }

        // Revoke the consumed token
        refreshTokenRepo.revokeByTokenHash(hash);

        UserAccount user = userRepo.findById(stored.getUserId())
                .orElseThrow(() -> new BadCredentialsException("User not found"));

        if (!"Active".equalsIgnoreCase(user.getAccountStatus())) {
            throw new DisabledException("Account is disabled");
        }

        String roleName = roleRepo.findById(user.getRoleId())
                .map(Role::getRoleName)
                .orElse("UNKNOWN");

        String accessToken = jwtTokenProvider.generateAccessToken(
                user.getUserId(), user.getUsername(), List.of(roleName), user.getFacilityId());
        String newRawRefresh = issueRefreshToken(user.getUserId(), stored.getTokenFamily());
        long expiresInSecs   = jwtProperties.getAccessTokenExpiryMs() / 1000;

        return new Object[]{new LoginResponse(accessToken, expiresInSecs), newRawRefresh};
    }

    // ── Logout ────────────────────────────────────────────────────────────────

    /** Revokes the current refresh token, invalidating the session. */
    public void logout(String rawToken) {
        if (rawToken != null && !rawToken.isBlank()) {
            refreshTokenRepo.revokeByTokenHash(sha256Hex(rawToken));
        }
    }

    /** Revokes ALL refresh tokens for a user (global logout / "log out everywhere"). */
    public void logoutAll(Long userId) {
        refreshTokenRepo.revokeAllForUser(userId);
    }

    // ── /me ──────────────────────────────────────────────────────────────────

    public MeResponse getMe(Long userId) {
        UserAccount user = userRepo.findById(userId)
                .orElseThrow(() -> new BadCredentialsException("User not found"));
        String roleName = roleRepo.findById(user.getRoleId())
                .map(Role::getRoleName)
                .orElse("UNKNOWN");

        MeResponse me = new MeResponse();
        me.setUserId(user.getUserId());
        me.setUsername(user.getUsername());
        me.setFullName(user.getFullName());
        me.setEmail(user.getEmail());
        me.setRoles(List.of(roleName));
        me.setFacilityId(user.getFacilityId());
        me.setAccountStatus(user.getAccountStatus());
        return me;
    }

    // ── Register ──────────────────────────────────────────────────────────────

    /** Admin-only user registration. Role enforcement is done at the controller layer. */
    public void register(RegisterRequest req) {
        if (userRepo.findByUsername(req.getUsername()).isPresent()) {
            throw new IllegalArgumentException("Username already taken: " + req.getUsername());
        }
        if (userRepo.findByEmail(req.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email already registered: " + req.getEmail());
        }

        Role role = roleRepo.findByName(req.getRole())
                .orElseThrow(() -> new IllegalArgumentException("Unknown role: " + req.getRole()));

        UserAccount user = new UserAccount();
        user.setUsername(req.getUsername());
        user.setFullName(req.getFullName());
        user.setEmail(req.getEmail());
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setRoleId(role.getRoleId());
        user.setFacilityId(req.getFacilityId());
        user.setAccountStatus("Active");
        userRepo.save(user);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Creates, persists, and returns a raw UUID refresh token.
     *
     * @param family pass the existing family UUID for rotation; null to start a new family
     */
    private String issueRefreshToken(Long userId, String family) {
        String rawToken   = UUID.randomUUID().toString();
        String tokenHash  = sha256Hex(rawToken);
        String tokenFamily = (family != null) ? family : UUID.randomUUID().toString();

        RefreshToken rt = new RefreshToken();
        rt.setUserId(userId);
        rt.setTokenHash(tokenHash);
        rt.setTokenFamily(tokenFamily);
        rt.setExpiryDate(Instant.now().plusMillis(jwtProperties.getRefreshTokenExpiryMs()));
        rt.setRevoked(false);
        refreshTokenRepo.save(rt);
        return rawToken;
    }

    /** SHA-256 hex digest of a UTF-8 string. */
    static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}

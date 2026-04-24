package com.cpsc471.pharma_supply.service;

import com.cpsc471.pharma_supply.dto.LoginRequest;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserAccountRepository userRepo;
    @Mock private RoleRepository roleRepo;
    @Mock private RefreshTokenRepository refreshTokenRepo;
    @Mock private JwtTokenProvider jwtTokenProvider;
    @Mock private LoginAttemptService loginAttemptService;

    private PasswordEncoder passwordEncoder;
    private JwtProperties jwtProperties;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(10);
        jwtProperties   = new JwtProperties();
        jwtProperties.setRefreshTokenExpiryMs(604_800_000L);
        jwtProperties.setAccessTokenExpiryMs(900_000L);

        authService = new AuthService(userRepo, roleRepo, refreshTokenRepo,
                jwtTokenProvider, jwtProperties, passwordEncoder, loginAttemptService);
    }

    // ── login: success ────────────────────────────────────────────────────────

    @Test
    void login_success_returnsTokenPair() {
        UserAccount user = makeUser(1L, "alice", "alice@test.com",
                passwordEncoder.encode("Pharma@1234!"), 2L, 2L);
        Role role = makeRole(2L, "PHARMACIST");

        when(loginAttemptService.isBlocked(any())).thenReturn(false);
        when(userRepo.findByUsername("alice")).thenReturn(Optional.of(user));
        when(roleRepo.findById(2L)).thenReturn(Optional.of(role));
        when(jwtTokenProvider.generateAccessToken(anyLong(), any(), any(), any()))
                .thenReturn("access.token.here");
        doNothing().when(refreshTokenRepo).save(any());

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("Pharma@1234!");

        Object[] result = authService.login(req, "127.0.0.1");

        assertThat(result[0]).isInstanceOf(
                com.cpsc471.pharma_supply.dto.LoginResponse.class);
        assertThat(result[1]).isInstanceOf(String.class);
        verify(loginAttemptService).recordSuccess(any());
    }

    // ── login: rate limiting ──────────────────────────────────────────────────

    @Test
    void login_whenBlocked_throwsLockedException() {
        when(loginAttemptService.isBlocked(any())).thenReturn(true);

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("anything");

        assertThatThrownBy(() -> authService.login(req, "10.0.0.1"))
                .isInstanceOf(LockedException.class);
    }

    // ── login: wrong password ─────────────────────────────────────────────────

    @Test
    void login_wrongPassword_throwsBadCredentials() {
        UserAccount user = makeUser(1L, "alice", "alice@test.com",
                passwordEncoder.encode("CorrectPassword!"), 2L, 2L);
        when(loginAttemptService.isBlocked(any())).thenReturn(false);
        when(userRepo.findByUsername("alice")).thenReturn(Optional.of(user));

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("WrongPassword!");

        assertThatThrownBy(() -> authService.login(req, "127.0.0.1"))
                .isInstanceOf(BadCredentialsException.class);
        verify(loginAttemptService).recordFailure(any());
    }

    // ── login: unknown user ───────────────────────────────────────────────────

    @Test
    void login_unknownUser_throwsBadCredentials() {
        when(loginAttemptService.isBlocked(any())).thenReturn(false);
        when(userRepo.findByUsername(any())).thenReturn(Optional.empty());
        when(userRepo.findByEmail(any())).thenReturn(Optional.empty());

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("nobody");
        req.setPassword("whatever");

        assertThatThrownBy(() -> authService.login(req, "127.0.0.1"))
                .isInstanceOf(BadCredentialsException.class);
    }

    // ── refresh: revoked token ────────────────────────────────────────────────

    @Test
    void refresh_revokedToken_revokesFamily() {
        String raw  = "test-uuid-value";
        String hash = AuthService.sha256Hex(raw);

        RefreshToken stored = new RefreshToken();
        stored.setTokenHash(hash);
        stored.setTokenFamily("family-uuid");
        stored.setRevoked(true);

        when(refreshTokenRepo.findByTokenHash(hash)).thenReturn(Optional.of(stored));

        assertThatThrownBy(() -> authService.refresh(raw))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("reuse detected");

        verify(refreshTokenRepo).revokeFamily("family-uuid");
    }

    // ── refresh: expired token ────────────────────────────────────────────────

    @Test
    void refresh_expiredToken_throwsBadCredentials() {
        String raw  = "test-expired-uuid";
        String hash = AuthService.sha256Hex(raw);

        RefreshToken stored = new RefreshToken();
        stored.setTokenHash(hash);
        stored.setTokenFamily("family-uuid");
        stored.setRevoked(false);
        stored.setExpiryDate(Instant.now().minusSeconds(60));

        when(refreshTokenRepo.findByTokenHash(hash)).thenReturn(Optional.of(stored));

        assertThatThrownBy(() -> authService.refresh(raw))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("expired");
    }

    // ── logout ────────────────────────────────────────────────────────────────

    @Test
    void logout_revokesToken() {
        String raw = "logout-uuid";
        authService.logout(raw);
        verify(refreshTokenRepo).revokeByTokenHash(AuthService.sha256Hex(raw));
    }

    @Test
    void logout_nullToken_doesNotThrow() {
        assertThatCode(() -> authService.logout(null)).doesNotThrowAnyException();
    }

    // ── register ──────────────────────────────────────────────────────────────

    @Test
    void register_duplicateUsername_throwsIllegalArgument() {
        when(userRepo.findByUsername("alice")).thenReturn(Optional.of(new UserAccount()));

        RegisterRequest req = new RegisterRequest();
        req.setUsername("alice");
        req.setEmail("new@test.com");
        req.setPassword("NewPass@1234");
        req.setRole("PHARMACIST");
        req.setFullName("Alice New");

        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Username already taken");
    }

    @Test
    void register_unknownRole_throwsIllegalArgument() {
        when(userRepo.findByUsername(any())).thenReturn(Optional.empty());
        when(userRepo.findByEmail(any())).thenReturn(Optional.empty());
        when(roleRepo.findByName("UNKNOWN_ROLE")).thenReturn(Optional.empty());

        RegisterRequest req = new RegisterRequest();
        req.setUsername("newuser");
        req.setEmail("new@test.com");
        req.setPassword("NewPass@1234");
        req.setRole("UNKNOWN_ROLE");
        req.setFullName("New User");

        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ── /me ───────────────────────────────────────────────────────────────────

    @Test
    void getMe_returnsUserProfile() {
        UserAccount user = makeUser(1L, "alice", "alice@test.com", "hash", 2L, 2L);
        Role role = makeRole(2L, "PHARMACIST");
        when(userRepo.findById(1L)).thenReturn(Optional.of(user));
        when(roleRepo.findById(2L)).thenReturn(Optional.of(role));

        MeResponse me = authService.getMe(1L);

        assertThat(me.getUsername()).isEqualTo("alice");
        assertThat(me.getRoles()).containsExactly("PHARMACIST");
        assertThat(me.getFacilityId()).isEqualTo(2L);
    }

    // ── sha256Hex ─────────────────────────────────────────────────────────────

    @Test
    void sha256Hex_isDeterministic() {
        String h1 = AuthService.sha256Hex("hello");
        String h2 = AuthService.sha256Hex("hello");
        assertThat(h1).isEqualTo(h2).hasSize(64);
    }

    @Test
    void sha256Hex_differentInputsProduceDifferentHashes() {
        assertThat(AuthService.sha256Hex("a")).isNotEqualTo(AuthService.sha256Hex("b"));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private UserAccount makeUser(Long id, String username, String email,
                                  String hash, Long roleId, Long facilityId) {
        UserAccount u = new UserAccount();
        u.setUserId(id);
        u.setUsername(username);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRoleId(roleId);
        u.setFacilityId(facilityId);
        u.setAccountStatus("Active");
        u.setFullName("Test User");
        return u;
    }

    private Role makeRole(Long id, String name) {
        Role r = new Role();
        r.setRoleId(id);
        r.setRoleName(name);
        return r;
    }
}

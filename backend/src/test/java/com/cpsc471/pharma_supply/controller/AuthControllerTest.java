package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.dto.LoginRequest;
import com.cpsc471.pharma_supply.dto.LoginResponse;
import com.cpsc471.pharma_supply.dto.MeResponse;
import com.cpsc471.pharma_supply.security.JwtProperties;
import com.cpsc471.pharma_supply.security.JwtTokenProvider;
import com.cpsc471.pharma_supply.security.UserPrincipal;
import com.cpsc471.pharma_supply.service.AuthService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Slice test for AuthController using @WebMvcTest.
 *
 * Note on csrf(): @WebMvcTest loads Spring Security including the CSRF filter
 * from our SecurityConfig. Even though the production config disables CSRF,
 * Spring Security's MockMvc integration requires .with(csrf()) on mutating
 * requests so the test's CSRF request post-processor can inject valid tokens.
 * Adding .with(csrf()) is safe whether CSRF is enabled or not — it is either
 * checked (enabled) or simply ignored (disabled).
 */
@WebMvcTest(AuthController.class)
class AuthControllerTest {

    @Autowired  private MockMvc mockMvc;
    @Autowired  private ObjectMapper objectMapper;

    @MockitoBean private AuthService authService;
    @MockitoBean private JwtProperties jwtProperties;
    /**
     * JwtAuthenticationFilter is a Filter @Component loaded by @WebMvcTest.
     * Mocking JwtTokenProvider prevents the filter from failing to initialise;
     * actual token validation is unit-tested in JwtTokenProviderTest.
     */
    @MockitoBean private JwtTokenProvider jwtTokenProvider;

    // ── POST /api/auth/login ──────────────────────────────────────────────────

    @Test
    void login_success_returns200WithAccessToken() throws Exception {
        when(jwtProperties.getRefreshTokenExpiryMs()).thenReturn(604_800_000L);
        when(jwtProperties.isCookieSecure()).thenReturn(false);
        when(authService.login(any(), any()))
                .thenReturn(new Object[]{new LoginResponse("access.token", 900L), "raw-refresh"});

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("Pharma@1234!");

        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access.token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(cookie().exists("refresh_token"))
                .andExpect(cookie().httpOnly("refresh_token", true));
    }

    @Test
    void login_wrongCredentials_returns401() throws Exception {
        when(authService.login(any(), any()))
                .thenThrow(new BadCredentialsException("Invalid credentials"));

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("WrongPassword");

        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void login_rateLimited_returns429() throws Exception {
        when(authService.login(any(), any()))
                .thenThrow(new LockedException("Too many failed attempts"));

        LoginRequest req = new LoginRequest();
        req.setUsernameOrEmail("alice");
        req.setPassword("anything");

        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void login_missingFields_returns400() throws Exception {
        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    // ── POST /api/auth/refresh ────────────────────────────────────────────────

    @Test
    void refresh_missingCookie_returns401() throws Exception {
        // Refresh is permitAll, so CSRF passes, then controller checks for cookie
        mockMvc.perform(post("/api/auth/refresh").with(csrf()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refresh_withValidCookie_returnsNewAccessToken() throws Exception {
        when(jwtProperties.getRefreshTokenExpiryMs()).thenReturn(604_800_000L);
        when(jwtProperties.isCookieSecure()).thenReturn(false);
        when(authService.refresh("valid-raw-token"))
                .thenReturn(new Object[]{new LoginResponse("new.access.token", 900L), "new-raw-refresh"});

        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new jakarta.servlet.http.Cookie("refresh_token", "valid-raw-token")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("new.access.token"));
    }

    // ── POST /api/auth/logout ─────────────────────────────────────────────────

    @Test
    void logout_withoutToken_returns204() throws Exception {
        // logout is permitAll so no auth required; should clear cookie and return 204
        mockMvc.perform(post("/api/auth/logout").with(csrf()))
                .andExpect(status().isNoContent());
    }

    // ── GET /api/auth/me ──────────────────────────────────────────────────────

    @Test
    void me_withoutAuth_returns401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void me_withUserPrincipal_returnsProfile() throws Exception {
        MeResponse me = new MeResponse();
        me.setUserId(1L);
        me.setUsername("alice");
        me.setRoles(List.of("PHARMACIST"));
        me.setFacilityId(2L);

        when(authService.getMe(1L)).thenReturn(me);

        // Build a real UserPrincipal and inject it into the security context via post-processor
        UserPrincipal principal = new UserPrincipal(
                1L, "alice",null, 2L,
                List.of(new SimpleGrantedAuthority("ROLE_PHARMACIST")));
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());

        mockMvc.perform(get("/api/auth/me").with(authentication(auth)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("alice"))
                .andExpect(jsonPath("$.roles[0]").value("PHARMACIST"));
    }

    // ── POST /api/auth/register ───────────────────────────────────────────────

    @Test
    void register_withoutAuth_returns401() throws Exception {
        // register is NOT permitAll; without auth → 401
        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"x\",\"email\":\"x@x.com\"," +
                                 "\"password\":\"12345678\",\"role\":\"PHARMACIST\"," +
                                 "\"fullName\":\"X User\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "PHARMACIST")
    void register_asNonAdmin_returns403() throws Exception {
        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"x\",\"email\":\"x@x.com\"," +
                                 "\"password\":\"12345678\",\"role\":\"PHARMACIST\"," +
                                 "\"fullName\":\"X User\"}"))
                .andExpect(status().isForbidden());
    }
}

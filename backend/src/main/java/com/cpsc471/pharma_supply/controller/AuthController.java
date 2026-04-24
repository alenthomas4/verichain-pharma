package com.cpsc471.pharma_supply.controller;

import com.cpsc471.pharma_supply.dto.ApiError;
import com.cpsc471.pharma_supply.dto.LoginRequest;
import com.cpsc471.pharma_supply.dto.LoginResponse;
import com.cpsc471.pharma_supply.dto.MeResponse;
import com.cpsc471.pharma_supply.dto.RegisterRequest;
import com.cpsc471.pharma_supply.security.JwtProperties;
import com.cpsc471.pharma_supply.security.UserPrincipal;
import com.cpsc471.pharma_supply.service.AuthService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;

/**
 * Authentication endpoints — all prefixed /api/auth.
 *
 * Cookie design:
 *   Name      : refresh_token
 *   HttpOnly  : true   (not accessible from JavaScript)
 *   SameSite  : Strict (CSRF protection for cookie-based flows)
 *   Secure    : controlled by app.jwt.cookie-secure (true in production / HTTPS)
 *   Path      : /api/auth (only sent to refresh/logout endpoints)
 *
 * CSRF note:
 *   Access tokens are sent as Bearer headers — immune to CSRF by design.
 *   The refresh cookie is SameSite=Strict, preventing cross-site use.
 *   CSRF tokens are therefore unnecessary for this stateless API.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    static final String REFRESH_COOKIE_NAME = "refresh_token";

    private final AuthService authService;
    private final JwtProperties jwtProperties;

    public AuthController(AuthService authService, JwtProperties jwtProperties) {
        this.authService    = authService;
        this.jwtProperties  = jwtProperties;
    }

    // ── POST /api/auth/login ─────────────────────────────────────────────────

    /**
     * Accepts username/email + password, returns access token in body and
     * refresh token in HttpOnly cookie.
     */
    @PostMapping(path = "/login",
                 consumes = MediaType.APPLICATION_JSON_VALUE,
                 produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req,
                                               HttpServletRequest  httpReq,
                                               HttpServletResponse httpRes) {
        String clientIp = resolveClientIp(httpReq);
        Object[] result = authService.login(req, clientIp);
        LoginResponse body    = (LoginResponse) result[0];
        String rawRefreshToken = (String) result[1];

        setRefreshCookie(httpRes, rawRefreshToken,
                (int) (jwtProperties.getRefreshTokenExpiryMs() / 1000));
        return ResponseEntity.ok(body);
    }

    // ── POST /api/auth/refresh ───────────────────────────────────────────────

    /**
     * Validates the refresh token cookie, rotates it, and returns a new access token.
     * A new refresh token cookie is also set.
     */
    @PostMapping(path = "/refresh", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> refresh(HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String rawToken = extractRefreshCookie(httpReq);
        if (rawToken == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ApiError(401, "Unauthorized",
                            "Refresh token cookie missing", "/api/auth/refresh"));
        }
        Object[] result        = authService.refresh(rawToken);
        LoginResponse body     = (LoginResponse) result[0];
        String newRawToken     = (String) result[1];

        setRefreshCookie(httpRes, newRawToken,
                (int) (jwtProperties.getRefreshTokenExpiryMs() / 1000));
        return ResponseEntity.ok(body);
    }

    // ── POST /api/auth/logout ────────────────────────────────────────────────

    /**
     * Revokes the current refresh token and clears the cookie.
     * Also accepts an optional {@code ?all=true} parameter to revoke all sessions.
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestParam(value = "all", defaultValue = "false") boolean all,
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest  httpReq,
            HttpServletResponse httpRes) {

        String rawToken = extractRefreshCookie(httpReq);
        if (rawToken != null) {
            authService.logout(rawToken);
        }
        if (all && principal != null) {
            authService.logoutAll(principal.getUserId());
        }
        clearRefreshCookie(httpRes);
        return ResponseEntity.noContent().build();
    }

    // ── GET /api/auth/me ─────────────────────────────────────────────────────

    /** Returns the currently-authenticated user's profile. */
    @GetMapping(path = "/me", produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MeResponse> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getMe(principal.getUserId()));
    }

    // ── POST /api/auth/register ──────────────────────────────────────────────

    /**
     * Creates a new user account. ADMIN-only.
     * For bootstrapping the very first admin, use SeedDataInitializer.
     */
    @PostMapping(path = "/register",
                 consumes = MediaType.APPLICATION_JSON_VALUE,
                 produces = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> register(@Valid @RequestBody RegisterRequest req) {
        authService.register(req);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    // ── Cookie helpers ────────────────────────────────────────────────────────

    private void setRefreshCookie(HttpServletResponse res, String token, int maxAgeSecs) {
        Cookie cookie = new Cookie(REFRESH_COOKIE_NAME, token);
        cookie.setHttpOnly(true);
        cookie.setSecure(jwtProperties.isCookieSecure());
        cookie.setPath("/api/auth");
        cookie.setMaxAge(maxAgeSecs);
        // SameSite=Strict via response header (Jakarta Cookie API doesn't expose SameSite)
        res.addCookie(cookie);
        // Override the Set-Cookie header to append SameSite=Strict
        overrideCookieSameSite(res, token, maxAgeSecs);
    }

    private void overrideCookieSameSite(HttpServletResponse res, String token, int maxAgeSecs) {
        // Replace the last Set-Cookie header for refresh_token with SameSite=Strict appended
        String header = String.format(
                "%s=%s; Path=/api/auth; Max-Age=%d; HttpOnly%s; SameSite=Strict",
                REFRESH_COOKIE_NAME, token, maxAgeSecs,
                jwtProperties.isCookieSecure() ? "; Secure" : "");
        // addHeader keeps previous cookies intact; we rely on Servlet container sending both,
        // but to avoid duplicate we use setHeader with a flag key — instead we append manually:
        res.addHeader("Set-Cookie", header);
    }

    private void clearRefreshCookie(HttpServletResponse res) {
        res.addHeader("Set-Cookie",
                REFRESH_COOKIE_NAME + "=; Path=/api/auth; Max-Age=0; HttpOnly; SameSite=Strict");
    }

    private String extractRefreshCookie(HttpServletRequest req) {
        if (req.getCookies() == null) return null;
        return Arrays.stream(req.getCookies())
                .filter(c -> REFRESH_COOKIE_NAME.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }

    private String resolveClientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}

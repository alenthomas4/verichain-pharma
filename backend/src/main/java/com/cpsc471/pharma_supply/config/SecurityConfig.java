package com.cpsc471.pharma_supply.config;

import com.cpsc471.pharma_supply.dto.ApiError;
import com.cpsc471.pharma_supply.security.JwtAuthenticationFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;

/**
 * Production-grade Spring Security configuration.
 *
 * Design decisions documented here:
 *
 * CSRF:
 *   Disabled for the entire API. Access tokens are Bearer-header tokens, which are
 *   immune to CSRF by definition (browsers never auto-attach Authorization headers).
 *   The refresh token cookie is SameSite=Strict, preventing cross-origin reads.
 *   If SameSite=None ever becomes necessary (embedded iframe auth), re-enable
 *   double-submit CSRF tokens on the /api/auth/refresh endpoint.
 *
 * Sessions:
 *   STATELESS — no HttpSession is created or used. All identity is in the JWT.
 *
 * Deny-by-default:
 *   All routes require authentication unless explicitly listed as public.
 *   Method-level @PreAuthorize further constrains based on role.
 */
@Configuration
@EnableMethodSecurity          // enables @PreAuthorize / @PostAuthorize on methods
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ObjectMapper objectMapper;

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:5174, http://localhost:5175}")
    private String allowedOriginsRaw;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter,
                          ObjectMapper objectMapper) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // ── CSRF: disabled for stateless JWT API (see javadoc above) ────
            .csrf(AbstractHttpConfigurer::disable)

            // ── CORS ─────────────────────────────────────────────────────────
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // ── Sessions: never create HttpSession ───────────────────────────
            .sessionManagement(sm ->
                sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // ── Public routes (no token required) ────────────────────────────
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/refresh",
                    "/api/auth/logout"   // allow unauthenticated logout to clear the refresh cookie
                ).permitAll()
                .anyRequest().authenticated()   // deny-by-default
            )

            // ── Custom JSON error responses ───────────────────────────────────
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(this::handleAuthenticationException)
                .accessDeniedHandler(this::handleAccessDeniedException)
            )

            // ── JWT filter runs before Spring's UsernamePasswordAuthFilter ────
            .addFilterBefore(jwtAuthenticationFilter,
                             UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    // beans

    /** BCrypt with strength 12. Use this bean everywhere password hashing is needed. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    /**
     * Exposes the AuthenticationManager so AuthService can wire it in if needed
     * for future programmatic authentication flows.
     */
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cfg = new CorsConfiguration();
        List<String> origins = Arrays.asList(allowedOriginsRaw.split(","));
        cfg.setAllowedOriginPatterns(origins);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        cfg.setExposedHeaders(List.of("Set-Cookie"));
        cfg.setAllowCredentials(true);      // required for cookie exchange
        cfg.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }

    // ── Error response helpers ────────────────────────────────────────────────

    private void handleAuthenticationException(HttpServletRequest req,
                                               HttpServletResponse res,
                                               org.springframework.security.core.AuthenticationException ex)
            throws IOException {
        writeError(res, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized",
                   ex.getMessage(), req.getRequestURI());
    }

    private void handleAccessDeniedException(HttpServletRequest req,
                                              HttpServletResponse res,
                                              org.springframework.security.access.AccessDeniedException ex)
            throws IOException {
        writeError(res, HttpServletResponse.SC_FORBIDDEN, "Forbidden",
                   "You do not have permission to access this resource", req.getRequestURI());
    }

    private void writeError(HttpServletResponse res, int status,
                             String error, String message, String path) throws IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(res.getWriter(),
                new ApiError(status, error, message, path));
    }
}

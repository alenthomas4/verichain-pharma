package com.cpsc471.pharma_supply.dto;

import java.time.Instant;

/**
 * Uniform error response body returned for 4xx / 5xx responses.
 *
 * Example:
 * <pre>
 * {
 *   "status":  401,
 *   "error":   "Unauthorized",
 *   "message": "JWT token is expired",
 *   "path":    "/api/drugs",
 *   "timestamp": "2026-04-15T10:00:00Z"
 * }
 * </pre>
 */
public class ApiError {

    private int status;
    private String error;
    private String message;
    private String path;
    private Instant timestamp;

    public ApiError() {}

    public ApiError(int status, String error, String message, String path) {
        this.status    = status;
        this.error     = error;
        this.message   = message;
        this.path      = path;
        this.timestamp = Instant.now();
    }

    public int getStatus()       { return status; }
    public void setStatus(int status) { this.status = status; }

    public String getError()     { return error; }
    public void setError(String error) { this.error = error; }

    public String getMessage()   { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getPath()      { return path; }
    public void setPath(String path) { this.path = path; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }
}

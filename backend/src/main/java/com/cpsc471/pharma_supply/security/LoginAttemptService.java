package com.cpsc471.pharma_supply.security;

import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory brute-force mitigation.
 *
 * After {@value #MAX_ATTEMPTS} consecutive failed logins from the same key
 * (IP address or username), the account/IP is blocked for {@value #BLOCK_MS} ms.
 *
 * NOTE: This is a single-node in-memory implementation. In a multi-node
 * deployment, replace with a distributed store (e.g. Redis) to share state.
 */
@Service
public class LoginAttemptService {

    static final int  MAX_ATTEMPTS = 5;
    static final long BLOCK_MS     = 15 * 60 * 1_000L; // 15 minutes

    private record Entry(int count, long firstFailMs) {}

    private final ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();

    /** Returns {@code true} when the key is currently rate-limited. */
    public boolean isBlocked(String key) {
        Entry e = store.get(key);
        if (e == null || e.count() < MAX_ATTEMPTS) return false;
        boolean stillBlocked = (System.currentTimeMillis() - e.firstFailMs()) < BLOCK_MS;
        if (!stillBlocked) store.remove(key);   // auto-expire
        return stillBlocked;
    }

    /** Record a failed login attempt for this key. */
    public void recordFailure(String key) {
        store.compute(key, (k, existing) -> {
            if (existing == null) return new Entry(1, System.currentTimeMillis());
            // Reset window if block period elapsed
            if ((System.currentTimeMillis() - existing.firstFailMs()) >= BLOCK_MS) {
                return new Entry(1, System.currentTimeMillis());
            }
            return new Entry(existing.count() + 1, existing.firstFailMs());
        });
    }

    /** Clear the failure count after a successful login. */
    public void recordSuccess(String key) {
        store.remove(key);
    }
}

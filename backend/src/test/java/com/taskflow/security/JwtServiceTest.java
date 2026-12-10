package com.taskflow.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String TEST_SECRET = "taskflow-test-secret-key-at-least-32-bytes-long";

    @Test
    void generateAndValidateToken_extractsUserIdAndTokenVersion() {
        JwtService jwtService = new JwtService(new JwtProperties(TEST_SECRET, 60_000L));
        UUID userId = UUID.randomUUID();

        String token = jwtService.generateToken(userId, "user@example.com", 3);

        assertTrue(jwtService.isTokenValid(token));
        assertEquals(userId, jwtService.extractUserId(token));
        assertEquals(3, jwtService.extractTokenVersion(token));
    }

    @Test
    void isTokenValid_returnsFalseForExpiredOrTamperedToken() {
        JwtService expiredService = new JwtService(new JwtProperties(TEST_SECRET, -1_000L));
        UUID userId = UUID.randomUUID();
        String expiredToken = expiredService.generateToken(userId, "user@example.com");

        assertFalse(expiredService.isTokenValid(expiredToken));
        assertFalse(expiredService.isTokenValid(expiredToken + "tampered"));
        assertFalse(expiredService.isTokenValid("not-a-jwt"));
    }
}

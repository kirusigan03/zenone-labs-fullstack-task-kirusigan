package com.taskflow.auth.dto;

public record AuthResponse(
        UserResponse user,
        String message
) {
}

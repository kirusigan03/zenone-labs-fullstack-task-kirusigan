package com.taskflow.user.service;

import com.taskflow.auth.dto.UserResponse;
import com.taskflow.auth.service.AuthService;
import com.taskflow.common.exception.PasswordMismatchException;
import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.user.dto.ChangePasswordRequest;
import com.taskflow.user.dto.UpdateProfileRequest;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import jakarta.servlet.http.HttpServletResponse;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthService authService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
    }

    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        String trimmedName = request.name().trim();
        if (trimmedName.length() < 2 || trimmedName.length() > 120) {
            throw new IllegalArgumentException("Name must be between 2 and 120 characters");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
        user.setName(trimmedName);
        User saved = userRepository.save(user);

        return new UserResponse(saved.getId(), saved.getName(), saved.getEmail(), saved.getCreatedAt());
    }

    @Transactional
    public void changePassword(
            UUID userId,
            ChangePasswordRequest request,
            HttpServletResponse response
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (!request.newPassword().equals(request.confirmNewPassword())) {
            throw new PasswordMismatchException("New password and confirm password do not match");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("New password must be different from your current password");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.incrementTokenVersion();
        userRepository.save(user);

        authService.logout(response);
    }
}

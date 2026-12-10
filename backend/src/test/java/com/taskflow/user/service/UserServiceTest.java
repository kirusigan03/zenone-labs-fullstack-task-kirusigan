package com.taskflow.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskflow.auth.dto.UserResponse;
import com.taskflow.auth.service.AuthService;
import com.taskflow.common.exception.PasswordMismatchException;
import com.taskflow.user.dto.ChangePasswordRequest;
import com.taskflow.user.dto.UpdateProfileRequest;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthService authService;

    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, passwordEncoder, authService);
    }

    @Test
    void updateProfile_trimsAndPersistsName() {
        UUID userId = UUID.randomUUID();
        User user = new User("Old Name", "user@example.com", "hash");
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse updated = userService.updateProfile(userId, new UpdateProfileRequest("  New Full Name  "));

        assertEquals("New Full Name", updated.name());
        assertEquals("user@example.com", updated.email());
    }

    @Test
    void updateProfile_rejectsTooShortTrimmedName() {
        UUID userId = UUID.randomUUID();
        assertThrows(IllegalArgumentException.class,
                () -> userService.updateProfile(userId, new UpdateProfileRequest("  A  ")));
    }

    @Test
    void changePassword_hashesNewPasswordIncrementsTokenVersionAndClearsCookie() {
        UUID userId = UUID.randomUUID();
        User user = new User("Kirusigan", "user@example.com", passwordEncoder.encode("OldPassword123!"));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        MockHttpServletResponse response = new MockHttpServletResponse();
        userService.changePassword(
                userId,
                new ChangePasswordRequest("OldPassword123!", "NewPassword123!", "NewPassword123!"),
                response
        );

        assertTrue(passwordEncoder.matches("NewPassword123!", user.getPasswordHash()));
        assertEquals(1, user.getTokenVersion());
        verify(authService).logout(response);
    }

    @Test
    void changePassword_rejectsWrongCurrentPasswordMismatchAndReuse() {
        UUID userId = UUID.randomUUID();
        User user = new User("Kirusigan", "user@example.com", passwordEncoder.encode("CurrentPass123!"));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(
                userId, new ChangePasswordRequest("WrongPass123!", "NewPass123!", "NewPass123!"), response));

        assertThrows(PasswordMismatchException.class, () -> userService.changePassword(
                userId, new ChangePasswordRequest("CurrentPass123!", "NewPass123!", "OtherPass123!"), response));

        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(
                userId, new ChangePasswordRequest("CurrentPass123!", "CurrentPass123!", "CurrentPass123!"), response));
    }
}

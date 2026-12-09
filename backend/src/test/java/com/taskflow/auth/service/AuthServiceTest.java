package com.taskflow.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskflow.auth.dto.AuthResponse;
import com.taskflow.auth.dto.LoginRequest;
import com.taskflow.auth.dto.RegisterRequest;
import com.taskflow.common.exception.DuplicateEmailException;
import com.taskflow.common.exception.InvalidCredentialsException;
import com.taskflow.common.exception.PasswordMismatchException;
import com.taskflow.security.CookieProperties;
import com.taskflow.security.JwtProperties;
import com.taskflow.security.JwtService;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import java.lang.reflect.Field;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        JwtProperties jwtProps = new JwtProperties("taskflow-test-secret-key-at-least-32-bytes-long", 86_400_000L);
        CookieProperties cookieProps = new CookieProperties("taskflow_token", false, "Lax");
        jwtService = new JwtService(jwtProps);
        authService = new AuthService(userRepository, passwordEncoder, jwtService, jwtProps, cookieProps);
    }

    @Test
    void register_createsUserHashesPasswordAndSetsHttpOnlyCookie() throws Exception {
        when(userRepository.existsByEmailIgnoreCase("kirusigan@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User user = inv.getArgument(0);
            Field idField = User.class.getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(user, UUID.randomUUID());
            return user;
        });

        MockHttpServletResponse httpResponse = new MockHttpServletResponse();
        RegisterRequest request = new RegisterRequest("Kirusigan", "  Kirusigan@Example.com ", "Password123!", "Password123!");

        AuthResponse result = authService.register(request, httpResponse);

        assertEquals("kirusigan@example.com", result.user().email());
        assertEquals("Registration successful", result.message());
        String setCookie = httpResponse.getHeader(HttpHeaders.SET_COOKIE);
        assertNotNull(setCookie);
        assertTrue(setCookie.contains("taskflow_token="));
        assertTrue(setCookie.contains("HttpOnly"));
    }

    @Test
    void register_throwsOnPasswordMismatch() {
        MockHttpServletResponse httpResponse = new MockHttpServletResponse();
        RegisterRequest request = new RegisterRequest("Kirusigan", "kirusigan@example.com", "Password123!", "Different123!");

        assertThrows(PasswordMismatchException.class, () -> authService.register(request, httpResponse));
    }

    @Test
    void register_throwsOnDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("dup@example.com")).thenReturn(true);
        MockHttpServletResponse httpResponse = new MockHttpServletResponse();
        RegisterRequest request = new RegisterRequest("User", "dup@example.com", "Password123!", "Password123!");

        assertThrows(DuplicateEmailException.class, () -> authService.register(request, httpResponse));
    }

    @Test
    void login_setsCookieForValidCredentials() throws Exception {
        String encoded = passwordEncoder.encode("Password123!");
        User user = new User("Kirusigan", "kirusigan@example.com", encoded);
        Field idField = User.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(user, UUID.randomUUID());

        when(userRepository.findByEmailIgnoreCase("kirusigan@example.com")).thenReturn(Optional.of(user));

        MockHttpServletResponse httpResponse = new MockHttpServletResponse();
        AuthResponse result = authService.login(new LoginRequest("kirusigan@example.com", "Password123!"), httpResponse);

        assertEquals("Login successful", result.message());
        assertNotNull(httpResponse.getHeader(HttpHeaders.SET_COOKIE));
        assertTrue(httpResponse.getHeader(HttpHeaders.SET_COOKIE).contains("taskflow_token="));
    }

    @Test
    void login_throwsOnInvalidPassword() {
        User user = new User("Kirusigan", "kirusigan@example.com", passwordEncoder.encode("CorrectPass123"));
        when(userRepository.findByEmailIgnoreCase("kirusigan@example.com")).thenReturn(Optional.of(user));

        MockHttpServletResponse httpResponse = new MockHttpServletResponse();

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("kirusigan@example.com", "WrongPass"), httpResponse));
    }

    @Test
    void logout_clearsAuthCookie() {
        MockHttpServletResponse httpResponse = new MockHttpServletResponse();
        authService.logout(httpResponse);

        String setCookie = httpResponse.getHeader(HttpHeaders.SET_COOKIE);
        assertNotNull(setCookie);
        assertTrue(setCookie.contains("Max-Age=0"));
        verify(userRepository, org.mockito.Mockito.never()).findAll();
    }
}

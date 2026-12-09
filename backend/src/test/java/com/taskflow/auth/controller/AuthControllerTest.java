package com.taskflow.auth.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskflow.auth.dto.AuthResponse;
import com.taskflow.auth.dto.LoginRequest;
import com.taskflow.auth.dto.RegisterRequest;
import com.taskflow.auth.dto.UserResponse;
import com.taskflow.auth.service.AuthService;
import com.taskflow.common.exception.DuplicateEmailException;
import com.taskflow.common.exception.GlobalExceptionHandler;
import com.taskflow.common.exception.InvalidCredentialsException;
import java.time.Instant;
import java.util.Collections;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    private MockMvc mockMvc;
    private UUID userId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(userId, null, Collections.emptyList())
        );

        mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(authService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void register_returnsCreatedForValidPayload() throws Exception {
        UserResponse user = new UserResponse(userId, "Kirusigan", "kirusigan@example.com", Instant.now());
        when(authService.register(any(RegisterRequest.class), any()))
                .thenReturn(new AuthResponse(user, "Registration successful"));

        String body = """
                {
                  "name": "Kirusigan",
                  "email": "kirusigan@example.com",
                  "password": "Password123!",
                  "confirmPassword": "Password123!"
                }
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value("kirusigan@example.com"));
    }

    @Test
    void register_returnsConflictOnDuplicateEmail() throws Exception {
        when(authService.register(any(RegisterRequest.class), any()))
                .thenThrow(new DuplicateEmailException("An account with this email already exists"));

        String body = """
                {
                  "name": "Kirusigan",
                  "email": "kirusigan@example.com",
                  "password": "Password123!",
                  "confirmPassword": "Password123!"
                }
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Duplicate Email"));
    }

    @Test
    void register_returnsBadRequestOnInvalidInput() throws Exception {
        String body = """
                {
                  "name": "",
                  "email": "not-an-email",
                  "password": "short",
                  "confirmPassword": "short"
                }
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation Error"))
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void login_returnsUnauthorizedOnBadCredentials() throws Exception {
        when(authService.login(any(LoginRequest.class), any()))
                .thenThrow(new InvalidCredentialsException("Invalid email or password"));

        String body = """
                {
                  "email": "kirusigan@example.com",
                  "password": "WrongPassword"
                }
                """;

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("Invalid Credentials"));
    }

    @Test
    void me_returnsCurrentUser() throws Exception {
        UserResponse user = new UserResponse(userId, "Kirusigan", "kirusigan@example.com", Instant.now());
        when(authService.getCurrentUser(userId)).thenReturn(user);

        mockMvc.perform(get("/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(userId.toString()))
                .andExpect(jsonPath("$.email").value("kirusigan@example.com"));
    }
}

package com.taskflow.security;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskflow.auth.controller.AuthController;
import com.taskflow.auth.dto.UserResponse;
import com.taskflow.auth.service.AuthService;
import com.taskflow.common.controller.HealthController;
import com.taskflow.common.exception.GlobalExceptionHandler;
import com.taskflow.task.controller.TaskController;
import com.taskflow.task.dto.TaskPageResponse;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.service.TaskService;
import com.taskflow.user.controller.UserController;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import com.taskflow.user.service.UserService;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(controllers = {TaskController.class, AuthController.class, UserController.class, HealthController.class})
@Import({
        SecurityConfig.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        AuthRateLimitFilter.class,
        GlobalExceptionHandler.class
})
@TestPropertySource(properties = {
        "app.jwt.secret=taskflow-test-secret-key-at-least-32-bytes-long",
        "app.jwt.expiration-ms=86400000",
        "app.cookie.name=taskflow_token",
        "app.cookie.secure=false",
        "app.cookie.same-site=Lax",
        "app.cors.allowed-origins=http://localhost:3000",
        "app.rate-limit.auth-max-requests=5",
        "app.rate-limit.window-seconds=60"
})
class SecurityFilterChainTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private TaskService taskService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void healthEndpoint_isPublicAndIncludesSecurityHeaders() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"));
    }

    @Test
    void tasksEndpoint_returnsUnauthorizedWithoutToken() throws Exception {
        mockMvc.perform(get("/tasks"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tasksEndpoint_returnsUnauthorizedWithInvalidToken() throws Exception {
        mockMvc.perform(get("/tasks")
                        .cookie(new Cookie("taskflow_token", "invalid.jwt.token")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tasksEndpoint_allowsBearerTokenAuthentication() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = new User("Bearer User", "user@example.com", "hashed");
        String token = jwtService.generateToken(userId, "user@example.com", user.getTokenVersion());

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(taskService.getTasks(
                eq(userId), any(), any(), any(), any(), any(), eq(0), eq(20), eq("createdAt"), eq("desc")))
                .thenReturn(new TaskPageResponse(List.of(), 0, 20, 0, 0, true, true));

        mockMvc.perform(get("/tasks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void tasksEndpoint_rejectsTokenWithStaleTokenVersion() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = new User("Rotated User", "rotated@example.com", "hashed");
        String oldToken = jwtService.generateToken(userId, "rotated@example.com", 0);
        user.incrementTokenVersion();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        mockMvc.perform(get("/tasks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + oldToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void cookieMutation_requiresValidCsrfToken() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = new User("Cookie User", "user@example.com", "hashed");
        String token = jwtService.generateToken(userId, "user@example.com", user.getTokenVersion());
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        Cookie authCookie = new Cookie("taskflow_token", token);

        String body = """
                {
                  "title": "CSRF protected task",
                  "status": "TODO"
                }
                """;

        // Without CSRF token -> 403 Forbidden
        mockMvc.perform(post("/tasks")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        // Fetch CSRF token from /auth/csrf
        MvcResult csrfResult = mockMvc.perform(get("/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie xsrfCookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");

        TaskResponse created = new TaskResponse(
                UUID.randomUUID(), "CSRF protected task", null, TaskStatus.TODO, TaskPriority.MEDIUM, null, false, Instant.now(), Instant.now());
        when(taskService.createTask(eq(userId), any(TaskRequest.class))).thenReturn(created);

        // With matching XSRF-TOKEN cookie and X-XSRF-TOKEN header -> 201 Created (twice, without token rotation)
        mockMvc.perform(post("/tasks")
                        .cookie(authCookie, xsrfCookie)
                        .header("X-XSRF-TOKEN", xsrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("CSRF protected task"));

        mockMvc.perform(post("/tasks")
                        .cookie(authCookie, xsrfCookie)
                        .header("X-XSRF-TOKEN", xsrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());

        // Password change also requires CSRF when cookie authenticated
        mockMvc.perform(put("/users/me/password")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"OldPass123!\",\"newPassword\":\"NewPass123!\",\"confirmNewPassword\":\"NewPass123!\"}"))
                .andExpect(status().isForbidden());

        // PATCH /users/me allowed through CORS with valid Origin + CSRF + cookie
        when(userService.updateProfile(eq(userId), any()))
                .thenReturn(new UserResponse(userId, "CORS User", "user@example.com", Instant.now()));
        mockMvc.perform(patch("/users/me")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                        .cookie(authCookie, xsrfCookie)
                        .header("X-XSRF-TOKEN", xsrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"CORS User\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("CORS User"));
    }

    @Test
    void authRateLimiter_blocksExcessiveLoginRequests() throws Exception {
        String body = """
                {
                  "email": "ratelimit@example.com",
                  "password": "Password123!"
                }
                """;

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/auth/login")
                            .header("X-Forwarded-For", "198.51.100." + i)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(post("/auth/login")
                        .header("X-Forwarded-For", "203.0.113.99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isTooManyRequests());
    }
}

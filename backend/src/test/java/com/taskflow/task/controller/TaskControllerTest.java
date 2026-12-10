package com.taskflow.task.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.taskflow.common.exception.GlobalExceptionHandler;
import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.task.dto.TaskPageResponse;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.dto.TaskStatsResponse;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.service.TaskService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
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
class TaskControllerTest {

    @Mock
    private TaskService taskService;

    private MockMvc mockMvc;
    private UUID userId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(userId, null, Collections.emptyList())
        );

        mockMvc = MockMvcBuilders.standaloneSetup(new TaskController(taskService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createTask_returnsCreatedTask() throws Exception {
        UUID taskId = UUID.randomUUID();
        TaskResponse response = new TaskResponse(
                taskId,
                "Prepare API docs",
                "Add Swagger annotations",
                TaskStatus.TODO,
                TaskPriority.HIGH,
                LocalDate.of(2026, 12, 11),
                false,
                Instant.now(),
                Instant.now()
        );

        when(taskService.createTask(eq(userId), any(TaskRequest.class))).thenReturn(response);

        String body = """
                {
                  "title": "Prepare API docs",
                  "description": "Add Swagger annotations",
                  "status": "TODO",
                  "priority": "HIGH",
                  "dueDate": "2026-12-11"
                }
                """;

        mockMvc.perform(post("/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(taskId.toString()))
                .andExpect(jsonPath("$.title").value("Prepare API docs"))
                .andExpect(jsonPath("$.status").value("TODO"))
                .andExpect(jsonPath("$.priority").value("HIGH"));
    }

    @Test
    void createTask_returnsBadRequestForInvalidPriority() throws Exception {
        String body = """
                {
                  "title": "Bad priority task",
                  "priority": "URGENT"
                }
                """;

        mockMvc.perform(post("/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Malformed Request"));
    }

    @Test
    void createTask_returnsBadRequestWhenTitleIsBlank() throws Exception {
        String body = """
                {
                  "title": "   ",
                  "description": "Missing title"
                }
                """;

        mockMvc.perform(post("/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation Error"))
                .andExpect(jsonPath("$.errors.title").exists());
    }

    @Test
    void getTasks_returnsPagedTasks() throws Exception {
        UUID taskId = UUID.randomUUID();
        TaskResponse item = new TaskResponse(
                taskId,
                "Deploy backend",
                "Check env vars",
                TaskStatus.IN_PROGRESS,
                TaskPriority.HIGH,
                LocalDate.of(2026, 12, 12),
                false,
                Instant.now(),
                Instant.now()
        );
        TaskPageResponse page = new TaskPageResponse(List.of(item), 0, 20, 1, 1, true, true);

        when(taskService.getTasks(
                eq(userId), eq(TaskStatus.IN_PROGRESS), eq(TaskPriority.HIGH), eq("Deploy"),
                any(), any(), eq(0), eq(20), eq("priority"), eq("desc")))
                .thenReturn(page);

        mockMvc.perform(get("/tasks")
                        .param("status", "IN_PROGRESS")
                        .param("priority", "HIGH")
                        .param("search", "Deploy")
                        .param("sortBy", "priority"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(taskId.toString()))
                .andExpect(jsonPath("$.content[0].priority").value("HIGH"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void getTasks_supportsDueDateRangeAndRejectsInvalidDate() throws Exception {
        LocalDate from = LocalDate.of(2026, 12, 1);
        LocalDate to = LocalDate.of(2026, 12, 31);
        TaskPageResponse page = new TaskPageResponse(List.of(), 0, 20, 0, 0, true, true);

        when(taskService.getTasks(
                eq(userId), any(), any(), any(), eq(from), eq(to),
                eq(0), eq(20), eq("dueDate"), eq("asc")))
                .thenReturn(page);

        mockMvc.perform(get("/tasks")
                        .param("dueFrom", "2026-12-01")
                        .param("dueTo", "2026-12-31")
                        .param("sortBy", "dueDate")
                        .param("sortDir", "asc"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/tasks")
                        .param("dueFrom", "not-a-date"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid Parameter"));
    }

    @Test
    void getTasks_returnsBadRequestForInvalidPriorityFilter() throws Exception {
        mockMvc.perform(get("/tasks")
                        .param("priority", "INVALID"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid Parameter"));
    }

    @Test
    void getTaskById_returnsNotFoundWhenMissingOrNotOwned() throws Exception {
        UUID taskId = UUID.randomUUID();
        when(taskService.getTaskById(userId, taskId)).thenThrow(new ResourceNotFoundException("Task not found"));

        mockMvc.perform(get("/tasks/" + taskId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Resource Not Found"));
    }

    @Test
    void getTaskById_returnsBadRequestForInvalidUuid() throws Exception {
        mockMvc.perform(get("/tasks/not-a-valid-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Invalid Parameter"));
    }

    @Test
    void updateTask_returnsUpdatedTask() throws Exception {
        UUID taskId = UUID.randomUUID();
        TaskResponse updated = new TaskResponse(
                taskId,
                "Updated title",
                "Updated description",
                TaskStatus.COMPLETED,
                TaskPriority.LOW,
                LocalDate.of(2026, 12, 12),
                false,
                Instant.now(),
                Instant.now()
        );

        when(taskService.updateTask(eq(userId), eq(taskId), any(TaskRequest.class))).thenReturn(updated);

        String body = """
                {
                  "title": "Updated title",
                  "description": "Updated description",
                  "status": "COMPLETED",
                  "priority": "LOW",
                  "dueDate": "2026-12-12"
                }
                """;

        mockMvc.perform(put("/tasks/" + taskId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated title"))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.priority").value("LOW"));
    }

    @Test
    void deleteTask_returnsNoContent() throws Exception {
        UUID taskId = UUID.randomUUID();
        doNothing().when(taskService).deleteTask(userId, taskId);

        mockMvc.perform(delete("/tasks/" + taskId))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteTask_returnsNotFoundWhenNotOwned() throws Exception {
        UUID taskId = UUID.randomUUID();
        doThrow(new ResourceNotFoundException("Task not found")).when(taskService).deleteTask(userId, taskId);

        mockMvc.perform(delete("/tasks/" + taskId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Resource Not Found"));
    }

    @Test
    void getTaskStats_returnsStats() throws Exception {
        TaskStatsResponse stats = new TaskStatsResponse(
                8, 3, 2, 3, 1, 37.5,
                new TaskStatsResponse.PriorityCounts(2, 4, 2),
                List.of(),
                List.of()
        );
        when(taskService.getTaskStats(userId)).thenReturn(stats);

        mockMvc.perform(get("/tasks/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(8))
                .andExpect(jsonPath("$.todo").value(3))
                .andExpect(jsonPath("$.inProgress").value(2))
                .andExpect(jsonPath("$.completed").value(3))
                .andExpect(jsonPath("$.overdue").value(1))
                .andExpect(jsonPath("$.completionRate").value(37.5))
                .andExpect(jsonPath("$.priorityCounts.high").value(2));
    }
}

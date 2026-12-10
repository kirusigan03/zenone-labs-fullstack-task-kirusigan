package com.taskflow.task.controller;

import com.taskflow.task.dto.TaskPageResponse;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.dto.TaskStatsResponse;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/tasks")
@Tag(name = "Tasks", description = "Authenticated task management endpoints")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    @Operation(summary = "List tasks for the authenticated user with filtering, date range, search, pagination, and sorting")
    public ResponseEntity<TaskPageResponse> getTasks(
            @AuthenticationPrincipal UUID userId,
            @Parameter(description = "Filter by task status") @RequestParam(required = false) TaskStatus status,
            @Parameter(description = "Filter by task priority") @RequestParam(required = false) TaskPriority priority,
            @Parameter(description = "Search in title or description") @RequestParam(required = false) String search,
            @Parameter(description = "Include tasks due on or after this ISO date (YYYY-MM-DD)")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueFrom,
            @Parameter(description = "Include tasks due on or before this ISO date (YYYY-MM-DD)")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Sort field: createdAt, dueDate, updatedAt, title, or priority")
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(
                taskService.getTasks(userId, status, priority, search, dueFrom, dueTo, page, size, sortBy, sortDir)
        );
    }

    @GetMapping("/stats")
    @Operation(summary = "Get task summary statistics for the authenticated user")
    public ResponseEntity<TaskStatsResponse> getTaskStats(@AuthenticationPrincipal UUID userId) {
        return ResponseEntity.ok(taskService.getTaskStats(userId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single task owned by the authenticated user")
    public ResponseEntity<TaskResponse> getTaskById(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(taskService.getTaskById(userId, id));
    }

    @PostMapping
    @Operation(summary = "Create a new task for the authenticated user")
    public ResponseEntity<TaskResponse> createTask(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody TaskRequest request
    ) {
        TaskResponse created = taskService.createTask(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing task owned by the authenticated user")
    public ResponseEntity<TaskResponse> updateTask(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID id,
            @Valid @RequestBody TaskRequest request
    ) {
        return ResponseEntity.ok(taskService.updateTask(userId, id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a task owned by the authenticated user")
    public ResponseEntity<Void> deleteTask(
            @AuthenticationPrincipal UUID userId,
            @PathVariable UUID id
    ) {
        taskService.deleteTask(userId, id);
        return ResponseEntity.noContent().build();
    }
}

package com.taskflow.task.dto;

import com.taskflow.task.entity.TaskStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TaskResponse(
        UUID id,
        String title,
        String description,
        TaskStatus status,
        LocalDate dueDate,
        boolean overdue,
        Instant createdAt,
        Instant updatedAt
) {
}

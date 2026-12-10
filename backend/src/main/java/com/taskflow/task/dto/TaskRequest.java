package com.taskflow.task.dto;

import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TaskRequest(
        @NotBlank(message = "Title is required")
        @Size(min = 1, max = 200, message = "Title must be between 1 and 200 characters")
        String title,

        @Size(max = 5000, message = "Description must not exceed 5000 characters")
        String description,

        TaskStatus status,

        LocalDate dueDate,

        TaskPriority priority
) {
    public TaskRequest(String title, String description, TaskStatus status, LocalDate dueDate) {
        this(title, description, status, dueDate, null);
    }
}

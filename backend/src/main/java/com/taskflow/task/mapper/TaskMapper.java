package com.taskflow.task.mapper;

import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.springframework.stereotype.Component;

@Component
public class TaskMapper {

    public TaskResponse toResponse(Task task) {
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        boolean overdue = task.getStatus() != TaskStatus.COMPLETED
                && task.getDueDate() != null
                && task.getDueDate().isBefore(todayUtc);

        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority() != null ? task.getPriority() : TaskPriority.MEDIUM,
                task.getDueDate(),
                overdue,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}

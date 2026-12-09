package com.taskflow.task.service;

import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.mapper.TaskMapper;
import com.taskflow.task.repository.TaskRepository;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final TaskMapper taskMapper;

    public TaskService(
            TaskRepository taskRepository,
            UserRepository userRepository,
            TaskMapper taskMapper
    ) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional
    public TaskResponse createTask(UUID userId, TaskRequest request) {
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        TaskStatus initialStatus = request.status() != null ? request.status() : TaskStatus.TODO;
        String normalizedDescription = request.description() != null ? request.description().trim() : null;

        Task task = new Task(
                request.title().trim(),
                normalizedDescription,
                initialStatus,
                request.dueDate(),
                owner
        );

        Task savedTask = taskRepository.save(task);
        return taskMapper.toResponse(savedTask);
    }
}

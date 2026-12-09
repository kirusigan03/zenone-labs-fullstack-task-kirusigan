package com.taskflow.task.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.mapper.TaskMapper;
import com.taskflow.task.repository.TaskRepository;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private UserRepository userRepository;

    private TaskService taskService;

    @BeforeEach
    void setUp() {
        taskService = new TaskService(taskRepository, userRepository, new TaskMapper());
    }

    @Test
    void createTask_assignsAuthenticatedOwnerAndDefaultsStatusToTodo() {
        UUID userId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");
        LocalDate dueDate = LocalDate.now().plusDays(3);

        when(userRepository.findById(userId)).thenReturn(Optional.of(owner));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskRequest request = new TaskRequest("  Write API tests  ", "  Verify ownership  ", null, dueDate);
        TaskResponse response = taskService.createTask(userId, request);

        ArgumentCaptor<Task> captor = ArgumentCaptor.forClass(Task.class);
        verify(taskRepository).save(captor.capture());
        Task saved = captor.getValue();

        assertEquals(owner, saved.getUser());
        assertEquals("Write API tests", saved.getTitle());
        assertEquals("Verify ownership", saved.getDescription());
        assertEquals(TaskStatus.TODO, saved.getStatus());
        assertEquals(dueDate, saved.getDueDate());
        assertEquals(TaskStatus.TODO, response.status());
    }

    @Test
    void createTask_throwsWhenAuthenticatedUserDoesNotExist() {
        UUID missingUserId = UUID.randomUUID();
        when(userRepository.findById(missingUserId)).thenReturn(Optional.empty());

        TaskRequest request = new TaskRequest("Task", "Desc", TaskStatus.IN_PROGRESS, null);

        assertThrows(ResourceNotFoundException.class, () -> taskService.createTask(missingUserId, request));
    }
}

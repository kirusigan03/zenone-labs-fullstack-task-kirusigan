package com.taskflow.task.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.task.dto.TaskPageResponse;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.dto.TaskStatsResponse;
import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.mapper.TaskMapper;
import com.taskflow.task.repository.TaskRepository;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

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
        assertEquals(TaskPriority.MEDIUM, saved.getPriority());
        assertEquals(dueDate, saved.getDueDate());
        assertEquals(TaskStatus.TODO, response.status());
        assertEquals(TaskPriority.MEDIUM, response.priority());
    }

    @Test
    void createTask_honorsExplicitPriorityWhenProvided() {
        UUID userId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");

        when(userRepository.findById(userId)).thenReturn(Optional.of(owner));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        TaskRequest request = new TaskRequest("Urgent patch", "Fix auth", TaskStatus.IN_PROGRESS, null, TaskPriority.HIGH);
        TaskResponse response = taskService.createTask(userId, request);

        assertEquals(TaskPriority.HIGH, response.priority());
    }

    @Test
    void createTask_throwsWhenAuthenticatedUserDoesNotExist() {
        UUID missingUserId = UUID.randomUUID();
        when(userRepository.findById(missingUserId)).thenReturn(Optional.empty());

        TaskRequest request = new TaskRequest("Task", "Desc", TaskStatus.IN_PROGRESS, null);

        assertThrows(ResourceNotFoundException.class, () -> taskService.createTask(missingUserId, request));
    }

    @Test
    void getTasks_filtersByUserAndMapsPageResponse() {
        UUID userId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");
        Task task = new Task("Review PR", "Check security config", TaskStatus.IN_PROGRESS, LocalDate.now().plusDays(1), owner);
        Page<Task> page = new PageImpl<>(List.of(task));

        when(taskRepository.findAll(org.mockito.ArgumentMatchers.<Specification<Task>>any(), any(Pageable.class)))
                .thenReturn(page);

        TaskPageResponse response = taskService.getTasks(
                userId, TaskStatus.IN_PROGRESS, TaskPriority.HIGH, "security", 0, 10, "dueDate", "asc");

        assertEquals(1, response.content().size());
        assertEquals("Review PR", response.content().get(0).title());
        assertEquals(1, response.totalElements());
    }

    @Test
    void getTasks_rejectsInvalidSortFieldOrPageSize() {
        UUID userId = UUID.randomUUID();

        assertThrows(IllegalArgumentException.class,
                () -> taskService.getTasks(userId, null, null, null, 0, 10, "passwordHash", "desc"));
        assertThrows(IllegalArgumentException.class,
                () -> taskService.getTasks(userId, null, null, null, 0, 101, "createdAt", "desc"));
        assertThrows(IllegalArgumentException.class,
                () -> taskService.getTasks(userId, null, null, null, -1, 10, "createdAt", "desc"));
        assertThrows(IllegalArgumentException.class,
                () -> taskService.getTasks(
                        userId, null, null, null,
                        LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1),
                        0, 10, "dueDate", "asc"));
    }

    @Test
    void getTasks_supportsSemanticPrioritySorting() {
        UUID userId = UUID.randomUUID();
        Page<Task> page = new PageImpl<>(List.of());
        when(taskRepository.findAll(org.mockito.ArgumentMatchers.<Specification<Task>>any(), any(Pageable.class)))
                .thenReturn(page);

        TaskPageResponse response = taskService.getTasks(userId, null, null, null, 0, 10, "priority", "desc");
        assertEquals(0, response.totalElements());
    }

    @Test
    void getTaskById_throwsWhenNotOwnedOrMissing() {
        UUID userId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        when(taskRepository.findByIdAndUserId(taskId, userId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> taskService.getTaskById(userId, taskId));
    }

    @Test
    void updateTask_updatesFieldsAndStatusForOwnedTask() {
        UUID userId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");
        Task existing = new Task("Old title", "Old desc", TaskStatus.TODO, TaskPriority.HIGH, LocalDate.now().plusDays(2), owner);

        when(taskRepository.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(existing));
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

        LocalDate newDueDate = LocalDate.now().plusDays(5);
        TaskRequest updateWithoutPriority = new TaskRequest("  New title  ", "  Updated desc  ", TaskStatus.COMPLETED, newDueDate);

        TaskResponse preservedResponse = taskService.updateTask(userId, taskId, updateWithoutPriority);

        assertEquals("New title", preservedResponse.title());
        assertEquals("Updated desc", preservedResponse.description());
        assertEquals(TaskStatus.COMPLETED, preservedResponse.status());
        assertEquals(TaskPriority.HIGH, preservedResponse.priority());
        assertEquals(newDueDate, preservedResponse.dueDate());

        TaskRequest updateWithPriority = new TaskRequest("New title", "Updated desc", TaskStatus.COMPLETED, newDueDate, TaskPriority.LOW);
        TaskResponse updatedPriorityResponse = taskService.updateTask(userId, taskId, updateWithPriority);
        assertEquals(TaskPriority.LOW, updatedPriorityResponse.priority());
    }

    @Test
    void updateTask_throwsWhenNotOwnedOrMissing() {
        UUID userId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        when(taskRepository.findByIdAndUserId(taskId, userId)).thenReturn(Optional.empty());

        TaskRequest updateRequest = new TaskRequest("New title", "Desc", TaskStatus.IN_PROGRESS, null);

        assertThrows(ResourceNotFoundException.class, () -> taskService.updateTask(userId, taskId, updateRequest));
    }

    @Test
    void deleteTask_deletesOwnedTask() {
        UUID userId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");
        Task existing = new Task("Delete me", null, TaskStatus.TODO, null, owner);

        when(taskRepository.findByIdAndUserId(taskId, userId)).thenReturn(Optional.of(existing));

        taskService.deleteTask(userId, taskId);

        verify(taskRepository).delete(existing);
    }

    @Test
    void deleteTask_throwsWhenNotOwnedOrMissing() {
        UUID userId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        when(taskRepository.findByIdAndUserId(taskId, userId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> taskService.deleteTask(userId, taskId));
    }

    @Test
    void getTaskStats_returnsUserSpecificCountsAndAnalytics() {
        UUID userId = UUID.randomUUID();
        User owner = new User("Kirusigan", "kirusigan@example.com", "hashed");
        Task upcoming = new Task("Upcoming deadline", null, TaskStatus.TODO, TaskPriority.HIGH, LocalDate.now().plusDays(2), owner);
        Task overdueTask = new Task("Missed deadline", null, TaskStatus.IN_PROGRESS, TaskPriority.MEDIUM, LocalDate.now().minusDays(1), owner);

        when(taskRepository.countByUserId(userId)).thenReturn(10L);
        when(taskRepository.countByUserIdAndStatus(userId, TaskStatus.TODO)).thenReturn(4L);
        when(taskRepository.countByUserIdAndStatus(userId, TaskStatus.IN_PROGRESS)).thenReturn(3L);
        when(taskRepository.countByUserIdAndStatus(userId, TaskStatus.COMPLETED)).thenReturn(3L);
        when(taskRepository.countOverdueByUserId(any(), any())).thenReturn(2L);
        when(taskRepository.countByUserIdAndPriority(userId, TaskPriority.HIGH)).thenReturn(2L);
        when(taskRepository.countByUserIdAndPriority(userId, TaskPriority.MEDIUM)).thenReturn(5L);
        when(taskRepository.countByUserIdAndPriority(userId, TaskPriority.LOW)).thenReturn(3L);
        when(taskRepository.findUpcomingDeadlines(any(), any(), any(), any())).thenReturn(List.of(upcoming));
        when(taskRepository.findOverdueTasks(any(), any(), any())).thenReturn(List.of(overdueTask));

        TaskStatsResponse stats = taskService.getTaskStats(userId);

        assertEquals(10L, stats.total());
        assertEquals(4L, stats.todo());
        assertEquals(3L, stats.inProgress());
        assertEquals(3L, stats.completed());
        assertEquals(2L, stats.overdue());
        assertEquals(30.0, stats.completionRate());
        assertEquals(2L, stats.priorityCounts().high());
        assertEquals(5L, stats.priorityCounts().medium());
        assertEquals(3L, stats.priorityCounts().low());
        assertEquals(1, stats.upcomingDeadlines().size());
        assertEquals("Upcoming deadline", stats.upcomingDeadlines().get(0).title());
        assertEquals(1, stats.overdueTasks().size());
        assertEquals("Missed deadline", stats.overdueTasks().get(0).title());
    }

    @Test
    void getTaskStats_handlesZeroTasksSafely() {
        UUID userId = UUID.randomUUID();
        when(taskRepository.countByUserId(userId)).thenReturn(0L);
        when(taskRepository.countByUserIdAndStatus(any(), any())).thenReturn(0L);
        when(taskRepository.countOverdueByUserId(any(), any())).thenReturn(0L);
        when(taskRepository.countByUserIdAndPriority(any(), any())).thenReturn(0L);
        when(taskRepository.findUpcomingDeadlines(any(), any(), any(), any())).thenReturn(List.of());
        when(taskRepository.findOverdueTasks(any(), any(), any())).thenReturn(List.of());

        TaskStatsResponse stats = taskService.getTaskStats(userId);

        assertEquals(0L, stats.total());
        assertEquals(0.0, stats.completionRate());
        assertEquals(0, stats.upcomingDeadlines().size());
        assertEquals(0, stats.overdueTasks().size());
    }
}

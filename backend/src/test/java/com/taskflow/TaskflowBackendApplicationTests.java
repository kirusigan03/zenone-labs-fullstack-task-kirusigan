package com.taskflow;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.taskflow.auth.dto.UserResponse;
import com.taskflow.common.exception.ResourceNotFoundException;
import com.taskflow.task.dto.TaskPageResponse;
import com.taskflow.task.dto.TaskRequest;
import com.taskflow.task.dto.TaskResponse;
import com.taskflow.task.dto.TaskStatsResponse;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import com.taskflow.task.service.TaskService;
import com.taskflow.user.dto.ChangePasswordRequest;
import com.taskflow.user.dto.UpdateProfileRequest;
import com.taskflow.user.entity.User;
import com.taskflow.user.repository.UserRepository;
import com.taskflow.user.service.UserService;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "TEST_DATASOURCE_URL", matches = ".+")
class TaskflowBackendApplicationTests {

    @Autowired
    private TaskService taskService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void contextLoads() {
    }

    @Test
    void priorityMigrationFilteringSortingAndOwnershipWorkOnNeonPostgres() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        User owner = userRepository.save(new User(
                "Priority Tester",
                "priority-" + suffix + "@test.local",
                "$2a$10$7EqJtq98hPqEX7fNZaFWoO"
        ));
        User otherUser = userRepository.save(new User(
                "Other Tester",
                "other-" + suffix + "@test.local",
                "$2a$10$7EqJtq98hPqEX7fNZaFWoO"
        ));

        try {
            TaskResponse low = taskService.createTask(owner.getId(),
                    new TaskRequest("Low task", "Desc", TaskStatus.TODO, LocalDate.of(2026, 11, 20), TaskPriority.LOW));
            TaskResponse defaulted = taskService.createTask(owner.getId(),
                    new TaskRequest("Default priority task", "Desc", TaskStatus.IN_PROGRESS, null));
            TaskResponse high = taskService.createTask(owner.getId(),
                    new TaskRequest("High task", "Desc", TaskStatus.TODO, LocalDate.of(2026, 12, 15), TaskPriority.HIGH));

            assertEquals(TaskPriority.MEDIUM, defaulted.priority());

            TaskPageResponse decRange = taskService.getTasks(
                    owner.getId(), null, null, null,
                    LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31),
                    0, 10, "dueDate", "asc");
            assertEquals(1, decRange.totalElements());
            assertEquals(high.id(), decRange.content().get(0).id());

            TaskPageResponse desc = taskService.getTasks(
                    owner.getId(), null, null, null, 0, 10, "priority", "desc");
            assertEquals(3, desc.totalElements());
            assertEquals(TaskPriority.HIGH, desc.content().get(0).priority());
            assertEquals(TaskPriority.MEDIUM, desc.content().get(1).priority());
            assertEquals(TaskPriority.LOW, desc.content().get(2).priority());

            TaskPageResponse asc = taskService.getTasks(
                    owner.getId(), null, null, null, 0, 10, "priority", "asc");
            assertEquals(TaskPriority.LOW, asc.content().get(0).priority());
            assertEquals(TaskPriority.MEDIUM, asc.content().get(1).priority());
            assertEquals(TaskPriority.HIGH, asc.content().get(2).priority());

            TaskPageResponse filtered = taskService.getTasks(
                    owner.getId(), TaskStatus.TODO, TaskPriority.HIGH, null, 0, 10, "createdAt", "desc");
            assertEquals(1, filtered.totalElements());
            assertEquals(high.id(), filtered.content().get(0).id());

            // Updating without priority preserves HIGH
            TaskResponse updated = taskService.updateTask(owner.getId(), high.id(),
                    new TaskRequest("High task renamed", "Desc", TaskStatus.IN_PROGRESS, LocalDate.now().plusDays(2)));
            assertEquals(TaskPriority.HIGH, updated.priority());

            // Cross-user access rejected
            assertThrows(ResourceNotFoundException.class,
                    () -> taskService.getTaskById(otherUser.getId(), low.id()));

            // Dashboard analytics aggregation matches owner tasks only (excluding completed from overdue)
            taskService.createTask(owner.getId(),
                    new TaskRequest("Done overdue", "Should not count overdue", TaskStatus.COMPLETED, LocalDate.of(2020, 1, 1), TaskPriority.LOW));
            TaskStatsResponse ownerStats = taskService.getTaskStats(owner.getId());
            assertEquals(4L, ownerStats.total());
            assertEquals(1L, ownerStats.completed());
            assertEquals(1L, ownerStats.overdue());
            assertEquals(25.0, ownerStats.completionRate());
            assertEquals(1L, ownerStats.priorityCounts().high());

            TaskStatsResponse otherStats = taskService.getTaskStats(otherUser.getId());
            assertEquals(0L, otherStats.total());

            // Profile update & password change increment token_version on Neon DB
            UserResponse updatedProfile = userService.updateProfile(owner.getId(), new UpdateProfileRequest("Updated Neon Owner"));
            assertEquals("Updated Neon Owner", updatedProfile.name());

            owner.setPasswordHash(passwordEncoder.encode("InitialPass123!"));
            userRepository.save(owner);
            userService.changePassword(
                    owner.getId(),
                    new ChangePasswordRequest("InitialPass123!", "RotatedPass123!", "RotatedPass123!"),
                    new MockHttpServletResponse()
            );
            User reloaded = userRepository.findById(owner.getId()).orElseThrow();
            assertEquals(1, reloaded.getTokenVersion());
        } finally {
            userRepository.deleteById(owner.getId());
            userRepository.deleteById(otherUser.getId());
        }
    }
}

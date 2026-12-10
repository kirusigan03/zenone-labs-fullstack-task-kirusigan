package com.taskflow.task.repository;

import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskPriority;
import com.taskflow.task.entity.TaskStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

    Optional<Task> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, TaskStatus status);

    long countByUserIdAndPriority(UUID userId, TaskPriority priority);

    @Query("""
            SELECT COUNT(t) FROM Task t
            WHERE t.user.id = :userId
              AND t.status <> com.taskflow.task.entity.TaskStatus.COMPLETED
              AND t.dueDate IS NOT NULL
              AND t.dueDate < :today
            """)
    long countOverdueByUserId(@Param("userId") UUID userId, @Param("today") LocalDate today);

    @Query("""
            SELECT t FROM Task t
            WHERE t.user.id = :userId
              AND t.status <> com.taskflow.task.entity.TaskStatus.COMPLETED
              AND t.dueDate IS NOT NULL
              AND t.dueDate >= :today
              AND t.dueDate <= :endDate
            ORDER BY t.dueDate ASC, t.createdAt DESC
            """)
    List<Task> findUpcomingDeadlines(
            @Param("userId") UUID userId,
            @Param("today") LocalDate today,
            @Param("endDate") LocalDate endDate,
            Pageable pageable
    );

    @Query("""
            SELECT t FROM Task t
            WHERE t.user.id = :userId
              AND t.status <> com.taskflow.task.entity.TaskStatus.COMPLETED
              AND t.dueDate IS NOT NULL
              AND t.dueDate < :today
            ORDER BY t.dueDate ASC, t.createdAt DESC
            """)
    List<Task> findOverdueTasks(
            @Param("userId") UUID userId,
            @Param("today") LocalDate today,
            Pageable pageable
    );
}

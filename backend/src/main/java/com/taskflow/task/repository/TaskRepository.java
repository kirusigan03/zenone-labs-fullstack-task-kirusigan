package com.taskflow.task.repository;

import com.taskflow.task.entity.Task;
import com.taskflow.task.entity.TaskStatus;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

    Optional<Task> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, TaskStatus status);

    @Query("""
            SELECT COUNT(t) FROM Task t
            WHERE t.user.id = :userId
              AND t.status <> com.taskflow.task.entity.TaskStatus.COMPLETED
              AND t.dueDate IS NOT NULL
              AND t.dueDate < :today
            """)
    long countOverdueByUserId(@Param("userId") UUID userId, @Param("today") LocalDate today);
}

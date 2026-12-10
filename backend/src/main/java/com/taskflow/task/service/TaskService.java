package com.taskflow.task.service;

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
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "dueDate", "updatedAt", "title", "priority");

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
        TaskPriority initialPriority = request.priority() != null ? request.priority() : TaskPriority.MEDIUM;
        String normalizedDescription = request.description() != null ? request.description().trim() : null;

        Task task = new Task(
                request.title().trim(),
                normalizedDescription,
                initialStatus,
                initialPriority,
                request.dueDate(),
                owner
        );

        Task savedTask = taskRepository.save(task);
        return taskMapper.toResponse(savedTask);
    }

    @Transactional(readOnly = true)
    public TaskPageResponse getTasks(
            UUID userId,
            TaskStatus status,
            TaskPriority priority,
            String search,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        return getTasks(userId, status, priority, search, null, null, page, size, sortBy, sortDir);
    }

    @Transactional(readOnly = true)
    public TaskPageResponse getTasks(
            UUID userId,
            TaskStatus status,
            TaskPriority priority,
            String search,
            LocalDate dueFrom,
            LocalDate dueTo,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        if (dueFrom != null && dueTo != null && dueFrom.isAfter(dueTo)) {
            throw new IllegalArgumentException("dueFrom must not be after dueTo");
        }
        if (page < 0) {
            throw new IllegalArgumentException("Page index must be 0 or greater");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("Page size must be between 1 and " + MAX_PAGE_SIZE);
        }
        String resolvedSortBy = (sortBy == null || sortBy.isBlank()) ? "createdAt" : sortBy.trim();
        if (!ALLOWED_SORT_FIELDS.contains(resolvedSortBy)) {
            throw new IllegalArgumentException("Invalid sort field: " + resolvedSortBy);
        }

        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        boolean semanticPrioritySort = "priority".equals(resolvedSortBy);
        Pageable pageable = semanticPrioritySort
                ? PageRequest.of(page, size)
                : PageRequest.of(page, size, Sort.by(direction, resolvedSortBy));

        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim().toLowerCase();
        Specification<Task> spec = buildTaskSpecification(
                userId,
                status,
                priority,
                normalizedSearch,
                dueFrom,
                dueTo,
                semanticPrioritySort ? direction : null
        );
        Page<Task> taskPage = taskRepository.findAll(spec, pageable);

        List<TaskResponse> content = taskPage.getContent().stream()
                .map(taskMapper::toResponse)
                .toList();

        return new TaskPageResponse(
                content,
                taskPage.getNumber(),
                taskPage.getSize(),
                taskPage.getTotalElements(),
                taskPage.getTotalPages(),
                taskPage.isFirst(),
                taskPage.isLast()
        );
    }

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        return taskMapper.toResponse(task);
    }

    @Transactional
    public TaskResponse updateTask(UUID userId, UUID taskId, TaskRequest request) {
        Task task = findOwnedTask(userId, taskId);

        task.setTitle(request.title().trim());
        task.setDescription(request.description() != null ? request.description().trim() : null);
        if (request.status() != null) {
            task.setStatus(request.status());
        }
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        task.setDueDate(request.dueDate());

        Task updatedTask = taskRepository.save(task);
        return taskMapper.toResponse(updatedTask);
    }

    @Transactional
    public void deleteTask(UUID userId, UUID taskId) {
        Task task = findOwnedTask(userId, taskId);
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public TaskStatsResponse getTaskStats(UUID userId) {
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        LocalDate upcomingEnd = todayUtc.plusDays(7);
        Pageable topFive = PageRequest.of(0, 5);

        long total = taskRepository.countByUserId(userId);
        long todo = taskRepository.countByUserIdAndStatus(userId, TaskStatus.TODO);
        long inProgress = taskRepository.countByUserIdAndStatus(userId, TaskStatus.IN_PROGRESS);
        long completed = taskRepository.countByUserIdAndStatus(userId, TaskStatus.COMPLETED);
        long overdue = taskRepository.countOverdueByUserId(userId, todayUtc);

        long highPriority = taskRepository.countByUserIdAndPriority(userId, TaskPriority.HIGH);
        long mediumPriority = taskRepository.countByUserIdAndPriority(userId, TaskPriority.MEDIUM);
        long lowPriority = taskRepository.countByUserIdAndPriority(userId, TaskPriority.LOW);

        double completionRate = total > 0
                ? Math.round((completed * 1000.0) / total) / 10.0
                : 0.0;

        List<TaskResponse> upcomingDeadlines = taskRepository.findUpcomingDeadlines(userId, todayUtc, upcomingEnd, topFive)
                .stream()
                .map(taskMapper::toResponse)
                .toList();

        List<TaskResponse> overdueTasks = taskRepository.findOverdueTasks(userId, todayUtc, topFive)
                .stream()
                .map(taskMapper::toResponse)
                .toList();

        return new TaskStatsResponse(
                total,
                todo,
                inProgress,
                completed,
                overdue,
                completionRate,
                new TaskStatsResponse.PriorityCounts(highPriority, mediumPriority, lowPriority),
                upcomingDeadlines,
                overdueTasks
        );
    }

    private Specification<Task> buildTaskSpecification(
            UUID userId,
            TaskStatus status,
            TaskPriority priority,
            String normalizedSearch,
            LocalDate dueFrom,
            LocalDate dueTo,
            Sort.Direction prioritySortDirection
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }

            if (dueFrom != null) {
                predicates.add(cb.isNotNull(root.get("dueDate")));
                predicates.add(cb.greaterThanOrEqualTo(root.get("dueDate"), dueFrom));
            }

            if (dueTo != null) {
                predicates.add(cb.isNotNull(root.get("dueDate")));
                predicates.add(cb.lessThanOrEqualTo(root.get("dueDate"), dueTo));
            }

            if (normalizedSearch != null) {
                String pattern = "%" + normalizedSearch + "%";
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), pattern);
                Predicate descriptionMatch = cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern);
                predicates.add(cb.or(titleMatch, descriptionMatch));
            }

            if (prioritySortDirection != null
                    && query.getResultType() != Long.class
                    && query.getResultType() != long.class) {
                Expression<Integer> priorityRank = cb.<Integer>selectCase()
                        .when(cb.equal(root.get("priority"), TaskPriority.HIGH), 3)
                        .when(cb.equal(root.get("priority"), TaskPriority.MEDIUM), 2)
                        .when(cb.equal(root.get("priority"), TaskPriority.LOW), 1)
                        .otherwise(0);
                Order primaryOrder = prioritySortDirection == Sort.Direction.ASC
                        ? cb.asc(priorityRank)
                        : cb.desc(priorityRank);
                query.orderBy(primaryOrder, cb.desc(root.get("createdAt")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private Task findOwnedTask(UUID userId, UUID taskId) {
        return taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }
}

package com.taskflow.task.dto;

import java.util.List;

public record TaskStatsResponse(
        long total,
        long todo,
        long inProgress,
        long completed,
        long overdue,
        double completionRate,
        PriorityCounts priorityCounts,
        List<TaskResponse> upcomingDeadlines,
        List<TaskResponse> overdueTasks
) {
    public TaskStatsResponse(long total, long todo, long inProgress, long completed, long overdue) {
        this(
                total,
                todo,
                inProgress,
                completed,
                overdue,
                total > 0 ? Math.round((completed * 1000.0) / total) / 10.0 : 0.0,
                new PriorityCounts(0, 0, 0),
                List.of(),
                List.of()
        );
    }

    public record PriorityCounts(
            long high,
            long medium,
            long low
    ) {
    }
}

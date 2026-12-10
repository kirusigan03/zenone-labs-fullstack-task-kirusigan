package com.taskflow.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> PROTECTED_AUTH_PATHS = Set.of("/auth/login", "/auth/register");
    private static final int MAX_TRACKED_KEYS = 10_000;

    private final int maxRequests;
    private final long windowMillis;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    public AuthRateLimitFilter(
            @Value("${app.rate-limit.auth-max-requests:20}") int maxRequests,
            @Value("${app.rate-limit.window-seconds:60}") long windowSeconds
    ) {
        this.maxRequests = maxRequests;
        this.windowMillis = windowSeconds * 1000L;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        boolean isAuthPost = HttpMethod.POST.matches(request.getMethod())
                && PROTECTED_AUTH_PATHS.contains(request.getRequestURI());
        boolean isPasswordPut = HttpMethod.PUT.matches(request.getMethod())
                && "/users/me/password".equals(request.getRequestURI());

        if (!isAuthPost && !isPasswordPut) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = Instant.now().toEpochMilli();
        if (counters.size() >= MAX_TRACKED_KEYS) {
            counters.entrySet().removeIf(entry -> now - entry.getValue().windowStartMs() >= windowMillis);
        }

        String remoteAddress = request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
        String clientKey = remoteAddress + ":" + request.getRequestURI();

        WindowCounter counter = counters.compute(clientKey, (key, existing) -> {
            if (existing == null || now - existing.windowStartMs() >= windowMillis) {
                return new WindowCounter(now, 1);
            }
            return new WindowCounter(existing.windowStartMs(), existing.count() + 1);
        });

        if (counter.count() > maxRequests) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            response.getWriter().write("""
                    {"title":"Too Many Requests","status":429,"detail":"Too many authentication attempts. Please try again shortly."}
                    """);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private record WindowCounter(long windowStartMs, int count) {
    }
}

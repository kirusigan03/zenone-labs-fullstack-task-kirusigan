# TaskFlow — Technical Walkthrough

## 1. Architecture Overview

TaskFlow is organized as a clean monorepo separating the Next.js App Router frontend (`frontend/`) from a modular monolithic Spring Boot backend (`backend/`) backed by Neon serverless PostgreSQL:

```text
Browser (Next.js Client UI)
   │  HTTPS / HTTP (Same-origin /api/* + HttpOnly JWT Cookie + X-XSRF-TOKEN)
   ▼
Next.js Route Handler Proxy (frontend/src/app/api/[...path]/route.ts)
   │  Reads process.env.BACKEND_URL at runtime; forwards Cookie, X-XSRF-TOKEN, and Set-Cookie
   ▼
Spring Boot 4.2.0 Backend (Java 21 LTS)
   ├── AuthRateLimitFilter (Fixed-window IP rate limiting on POST /auth/login & /auth/register)
   ├── CsrfFilter (CookieCsrfTokenRepository + NullAuthenticatedSessionStrategy)
   ├── JwtAuthenticationFilter (Extracts JWT from HttpOnly cookie or Bearer header)
   ├── Controllers -> Services -> Repositories / JPA Specifications -> PostgreSQL
   ├── HikariCP Pool ──► Neon Pooled Endpoint (-pooler, ?sslmode=require)
   └── Flyway        ──► Neon Direct Endpoint (?sslmode=require)
```

## 2. Technology Choices

- **Frontend (`frontend/`)**: Next.js `16.5.1` (App Router, TypeScript strict mode, `output: "standalone"`), Tailwind CSS v4, Radix Dialog (`@radix-ui/react-dialog`), Lucide React, React Hook Form + `@hookform/resolvers` + Zod v4, TanStack Query v5, and Sonner toasts.
- **Backend (`backend/`)**: Java 21 LTS, Spring Boot `4.2.0`, Spring Web, Spring Security, Spring Data JPA + Hibernate 7 (`ddl-auto: validate`), Jakarta Bean Validation, JJWT `0.12.6`, BCrypt, Flyway (`flyway-database-postgresql`), PostgreSQL JDBC (`42.7.14`), Springdoc OpenAPI (`2.8.5`), and Spring Boot Actuator.
- **Database**: Neon PostgreSQL exclusively (no local PostgreSQL, H2, SQLite, or database containers).

## 3. Authentication & Security Architecture

- **Password Hashing**: `AuthService` encodes passwords with `BCryptPasswordEncoder` and normalizes emails (`trim().toLowerCase()`).
- **Stateless JWT Cookies**: On `POST /auth/register` and `POST /auth/login`, `JwtService` issues an HMAC-SHA signed JWT containing the user's UUID (`sub`) and email, returned inside an `HttpOnly` cookie (`taskflow_token`, `Path=/`, `SameSite=Lax` in same-origin proxy architecture, `Secure=true` in `prod` profile). Tokens are never stored in `localStorage` or `sessionStorage`.
- **CSRF Protection**: `SecurityConfig` configures `CookieCsrfTokenRepository.withHttpOnlyFalse()` (`XSRF-TOKEN` cookie / `X-XSRF-TOKEN` header) with a `requireCsrfProtectionMatcher` targeting cookie-authenticated state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE` carrying `taskflow_token` without an `Authorization: Bearer` header). `NullAuthenticatedSessionStrategy` is configured on CSRF so stateless JWT authentication on every request does not trigger `CsrfAuthenticationStrategy` token rotation mid-session.
- **Error & Header Hygiene**: `SecurityConfig` configures `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and an explicit `accessDeniedHandler` returning RFC 9457 JSON `403`. `GlobalExceptionHandler` (`@RestControllerAdvice`) returns `ProblemDetail` JSON for validation, parameter type mismatch, malformed JSON, duplicate email (`409`), invalid credentials (`401`), not found (`404`), and generic fallback (`500`) without exposing stack traces.
- **Rate Limiting**: `AuthRateLimitFilter` enforces fixed-window limits on `POST /auth/login` and `POST /auth/register` using `request.getRemoteAddr()` (ignoring untrusted `X-Forwarded-For` headers unless `FORWARD_HEADERS_STRATEGY=framework` is enabled behind a trusted reverse proxy) and evicts expired entries above `10,000` keys.

## 4. Database Schema & Migrations

Flyway manages schema versioning via `backend/src/main/resources/db/migration/V1__init_schema.sql`:
- `users`: `id` (`UUID` PK), `name`, `email` (`UNIQUE`), `password_hash`, `created_at`, `updated_at` (`TIMESTAMPTZ`, UTC).
- `tasks`: `id` (`UUID` PK), `title`, `description`, `status` (`CHECK (status IN ('TODO', 'IN_PROGRESS', 'COMPLETED'))`), `due_date` (`DATE`), `user_id` (`UUID` FK `REFERENCES users(id) ON DELETE CASCADE`), `created_at`, `updated_at`.
- **Indexes**: `idx_tasks_user_id`, `idx_tasks_user_status`, `idx_tasks_user_due_date`, `idx_tasks_user_created_at`.
- **Neon Split Endpoints**: `SPRING_DATASOURCE_URL` targets the Neon `-pooler` endpoint for runtime queries via HikariCP, while `SPRING_FLYWAY_URL` targets the direct Neon endpoint for Flyway migrations.

## 5. API Design & Ownership Enforcement

Every task operation derives the authenticated owner solely from `@AuthenticationPrincipal UUID userId` populated by `JwtAuthenticationFilter`:
- `TaskService.getTaskById`, `updateTask`, and `deleteTask` query `taskRepository.findByIdAndUserId(taskId, userId)` and throw `ResourceNotFoundException` (`404`) when missing or owned by a different user.
- `TaskService.getTasks` uses `JpaSpecificationExecutor<Task>` (`Specification<Task>`) to compose predicates dynamically for `user.id`, optional `status`, and optional case-insensitive `search` on `title` and `description`, preventing PostgreSQL `lower(bytea)` null-parameter typing issues.
- Pagination enforces `page >= 0`, `1 <= size <= 100`, and an allowlist of sort fields (`createdAt`, `dueDate`, `updatedAt`, `title`).
- `GET /tasks/stats` queries user-scoped counts (`total`, `todo`, `inProgress`, `completed`, `overdue` using UTC `LocalDate`).
- Interactive documentation is exposed via `/swagger-ui.html` and `/v3/api-docs`, alongside a safe public `GET /health` endpoint.

## 6. Frontend Architecture

- **Runtime Same-Origin Proxy**: `frontend/src/app/api/[...path]/route.ts` reads `process.env.BACKEND_URL` at runtime and forwards cookies, headers, query parameters, bodies, and `Set-Cookie` headers between Next.js and Spring Boot.
- **API Client & Query Cache**: `frontend/src/lib/api-client.ts` wraps `fetch` with `credentials: "include"`, automatic `X-XSRF-TOKEN` initialization via `/api/auth/csrf`, single-retry `403` CSRF recovery, `ApiError` parsing, and `401` session expiry redirection. `AuthProvider` (`use-auth.tsx`) clears TanStack Query caches on logout and login transitions.
- **UI Modules**:
  - `(auth)/login` & `(auth)/register`: React Hook Form + Zod validation, password visibility toggles, inline & server error alerts.
  - `(dashboard)/layout.tsx`: `ProtectedRoute` + responsive `AppShell` (desktop sidebar, mobile collapsible drawer, skip link, Escape handling).
  - `(dashboard)/dashboard` & `(dashboard)/tasks`: `StatsCards`, responsive `TaskList` (desktop table + mobile cards), timezone-safe `YYYY-MM-DD` `formatDueDate`, `TaskFormDialog` (reusable create/edit), `DeleteTaskDialog`, `TaskToolbar` (debounced search, status filter, sort controls), and `TaskPagination`.

## 7. Testing Strategy

- **Backend**: JUnit 5 + Mockito (`AuthServiceTest`, `TaskServiceTest`, `JwtServiceTest`) and MockMvc (`AuthControllerTest`, `TaskControllerTest`, `SecurityFilterChainTest` with `@WebMvcTest`), plus `@SpringBootTest` (`TaskflowBackendApplicationTests`) isolated under `@ActiveProfiles("test")` and gated on `TEST_DATASOURCE_URL`.
- **Frontend Unit/Component**: Vitest + React Testing Library (`tests/auth.test.tsx`, `tests/tasks.test.tsx`).
- **End-to-End Browser Regression**: Playwright (`tests/e2e/taskflow.spec.ts`) covering registration, login/logout, invalid credentials, task CRUD, search/filtering, session restoration on reload, zero horizontal overflow across `360px`–`1440px`, and visual screenshot capture.

## 8. Containerization & Deployment

- **Docker**: Multi-stage `backend/Dockerfile` (`eclipse-temurin:21-jdk-alpine` -> `21-jre-alpine`, non-root `spring` user) and `frontend/Dockerfile` (`node:22-alpine`, Next.js `standalone` output, non-root `nextjs` user), orchestrated via `docker-compose.yml` against external Neon PostgreSQL.
- **CI**: `.github/workflows/frontend-ci.yml` and `.github/workflows/backend-ci.yml` validate compilation, type checking, linting, unit tests, and production builds on `main` pushes and PRs.
- **Production Targets (Phase 4)**: Render (`render.yaml`, `prod` profile, `APP_COOKIE_SECURE=true`, `FORWARD_HEADERS_STRATEGY=framework`) for Spring Boot, Vercel (`frontend` root, `BACKEND_URL` runtime env) for Next.js, and Neon PostgreSQL.

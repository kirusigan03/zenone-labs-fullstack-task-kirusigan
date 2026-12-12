# TaskFlow — Technical Walkthrough

## 1. Architecture Overview

TaskFlow is organized as a modular monorepo separating the Next.js App Router frontend (`frontend/`) from a Spring Boot backend (`backend/`) backed by Neon serverless PostgreSQL:

```text
Browser (Next.js Client UI: /login, /register, /dashboard, /tasks, /board, /calendar, /settings)
   │  HTTPS / HTTP (Same-origin /api/* + HttpOnly JWT Cookie + X-XSRF-TOKEN)
   ▼
Next.js Route Handler Proxy (frontend/src/app/api/[...path]/route.ts)
   │  Reads process.env.BACKEND_URL at runtime; forwards GET/POST/PUT/PATCH/DELETE, Cookie, X-XSRF-TOKEN, and Set-Cookie
   ▼
Spring Boot 4.2.0 Backend (Java 21 LTS)
   ├── AuthRateLimitFilter (Fixed-window IP rate limiting on POST /auth/login, POST /auth/register, PUT /users/me/password)
   ├── CsrfFilter (CookieCsrfTokenRepository + NullAuthenticatedSessionStrategy)
   ├── JwtAuthenticationFilter (Extracts JWT, checks token_version claim against persisted User.tokenVersion)
   ├── Controllers -> Services -> Repositories / JPA Specifications -> PostgreSQL
   ├── HikariCP Pool ──► Neon Pooled Endpoint (-pooler, ?sslmode=require)
   └── Flyway        ──► Neon Direct Endpoint (?sslmode=require)
```

## 2. Technology Choices

- **Frontend (`frontend/`)**: Next.js `16.5.1` (App Router, TypeScript strict mode, `output: "standalone"`, dev indicator disabled), Tailwind CSS v4, Radix Dialog (`@radix-ui/react-dialog`), `@dnd-kit/core` + `@dnd-kit/utilities`, Lucide React, React Hook Form + `@hookform/resolvers` + Zod v4, TanStack Query v5, and Sonner toasts.
- **Backend (`backend/`)**: Java 21 LTS, Spring Boot `4.2.0`, Spring Web, Spring Security, Spring Data JPA + Hibernate 7 (`ddl-auto: validate`), Jakarta Bean Validation, JJWT `0.12.6`, BCrypt, Flyway (`flyway-database-postgresql`), PostgreSQL JDBC (`42.7.14`), Springdoc OpenAPI (`2.8.5`), and Spring Boot Actuator.
- **Database**: Neon PostgreSQL exclusively (separate development `testing` branch and isolated `integration-testing` child branch; no local PostgreSQL, H2, SQLite, or database containers).

## 3. Authentication & Security Architecture

- **Password Hashing**: `AuthService` and `UserService` encode passwords with `BCryptPasswordEncoder`; emails are normalized (`trim().toLowerCase()`).
- **Stateless JWT Cookies & Token Revocation**: On `POST /auth/register` and `POST /auth/login`, `JwtService` issues an HMAC-SHA signed JWT containing the user's UUID (`sub`), `email`, and `tv` (`tokenVersion`), returned inside an `HttpOnly` cookie (`taskflow_token`, `Path=/`, `SameSite=Lax`, `Secure=true` in `prod`). Changing a password via `PUT /users/me/password` validates the current password, increments `User.tokenVersion` (`V3__add_user_token_version.sql`), and clears `taskflow_token`, so any stale pre-change JWT fails validation in `JwtAuthenticationFilter` (`401 Unauthorized`).
- **CSRF & CORS Protection**: `SecurityConfig` configures `CookieCsrfTokenRepository.withHttpOnlyFalse()` (`XSRF-TOKEN` cookie / `X-XSRF-TOKEN` header) with a matcher covering cookie-authenticated `POST`, `PUT`, `PATCH`, and `DELETE` requests, `NullAuthenticatedSessionStrategy` to prevent token rotation races, and explicit CORS methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`).
- **Rate Limiting & Error Hygiene**: `AuthRateLimitFilter` enforces fixed-window limits on `POST /auth/login`, `POST /auth/register`, and `PUT /users/me/password` using `request.getRemoteAddr()` (or resolved reverse-proxy client IP when `FORWARD_HEADERS_STRATEGY=framework` is enabled). `GlobalExceptionHandler` returns RFC 9457 `ProblemDetail` JSON without exposing stack traces.

## 4. Database Schema & Migrations

Flyway manages schema versioning under `backend/src/main/resources/db/migration/`:
- `V1__init_schema.sql`: Creates `users` and `tasks` (`TODO`, `IN_PROGRESS`, `COMPLETED`) tables with UUID PKs, unique email constraint, FK cascade, UTC `TIMESTAMPTZ`, `DATE` due dates, and composite user indexes.
- `V2__add_task_priority.sql`: Adds `priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'` with `chk_tasks_priority` (`LOW`, `MEDIUM`, `HIGH`) and `idx_tasks_user_priority`.
- `V3__add_user_token_version.sql`: Adds `token_version INTEGER NOT NULL DEFAULT 0` to `users` for stateless session invalidation after password updates.

## 5. API Design & Ownership Enforcement

Every task and profile operation derives the authenticated owner solely from `@AuthenticationPrincipal UUID userId`:
- `TaskService.getTaskById`, `updateTask`, and `deleteTask` query `taskRepository.findByIdAndUserId(taskId, userId)` and throw `ResourceNotFoundException` (`404`) when missing or owned by another user.
- `TaskService.getTasks` uses `JpaSpecificationExecutor<Task>` to compose predicates for `user.id`, optional `status`, optional `priority`, optional `dueFrom`/`dueTo` date-range bounds, and case-insensitive `search` on `title` and `description`.
- Sorting supports allowlisted fields (`createdAt`, `dueDate`, `updatedAt`, `title`, plus semantic `CASE` ranking for `priority` so `HIGH` > `MEDIUM` > `LOW`), while pagination enforces `page >= 0` and `1 <= size <= 100`.
- `GET /tasks/stats` returns `total`, `todo`, `inProgress`, `completed`, `overdue`, `completionRate`, `priorityCounts` (`high`, `medium`, `low`), and bounded lists of `upcomingDeadlines` (next 7 UTC days) and `overdueTasks`.
- `PATCH /users/me` updates the authenticated user's name; `PUT /users/me/password` verifies the current password, rejects identical replacements, updates the BCrypt hash, increments `tokenVersion`, and expires the session cookie.
- Swagger UI is available at `/swagger-ui.html` (`/v3/api-docs`) alongside public `GET /health`.

## 6. Frontend Architecture

- **Runtime Same-Origin Proxy**: `frontend/src/app/api/[...path]/route.ts` forwards `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS` using runtime `BACKEND_URL` and preserves `Set-Cookie` headers.
- **UI Modules (`frontend/src/`)**:
  - `(auth)/login` & `(auth)/register`: React Hook Form + Zod validation with password visibility toggles.
  - `(dashboard)/layout.tsx`: `ProtectedRoute` + responsive `AppShell` (desktop sidebar with anchored profile card & Sign out button, mobile drawer, skip link, Escape handling).
  - `(dashboard)/dashboard`: `StatsCards` + `DashboardAnalytics` (SVG donut chart, completion progress bar, horizontal priority bars, 7-day upcoming & overdue panels) + recent tasks table.
  - `(dashboard)/tasks`: `TaskToolbar` (debounced search, status filter, priority filter, allowlisted/priority sorting), `TaskList` (desktop table + mobile cards), `TaskPagination`, reusable `TaskFormDialog`, and `DeleteTaskDialog`.
  - `(dashboard)/board`: Kanban Board with `@dnd-kit/core` drag-and-drop, accessible non-drag status selector, bounded `useInfiniteQuery` loading (`20` per column), and optimistic rollback.
  - `(dashboard)/calendar`: Monthly calendar grid using DST-safe UTC-day math (`calendar-utils.ts`), `dueFrom`/`dueTo` server filtering, date overflow indicator, selected-date detail panel, and prefilled task creation.
  - `(dashboard)/settings`: `ProfileSettingsView` (`PATCH /users/me`, `PUT /users/me/password`, and immediate post-password-change sign-in redirection).

## 7. Testing Strategy

- **Backend (`55/55` verified both locally and in GitHub Actions `Backend CI` / `Backend Deploy AKS` against isolated Neon `ep-super-truth-bislte7d`)**: JUnit 5 + Mockito (`AuthServiceTest`, `TaskServiceTest`, `JwtServiceTest`, `UserServiceTest`), MockMvc `@WebMvcTest` (`AuthControllerTest`, `TaskControllerTest`, `UserControllerTest`, `SecurityFilterChainTest`), and `@SpringBootTest` (`TaskflowBackendApplicationTests` under `@ActiveProfiles("test")`).
- **Frontend Unit/Component (`26/26` passing)**: Vitest + React Testing Library (`auth.test.tsx`, `tasks.test.tsx`, `board.test.tsx`, `calendar.test.tsx`, `dashboard.test.tsx`, `settings.test.tsx`).
- **Playwright E2E (`1 passed` against live Netlify + AKS production & Docker Compose)**: Registration, task priority CRUD & sorting, Kanban drag-and-drop & rollback/status sync, Calendar navigation & prefilled creation, Dashboard analytics, Profile Settings & stale JWT invalidation (`401`), cross-user isolation (`404`), responsiveness across `360px`–`1440px`, zero hydration warnings or runtime errors, and 12 desktop/mobile screenshots.

## 8. Containerization & Deployment

- **Docker**: Multi-stage `backend/Dockerfile` (`eclipse-temurin:21-jdk-alpine` -> `21-jre-alpine`, non-root `spring` user, `exec java` for graceful SIGTERM) and `frontend/Dockerfile` (`node:22-alpine`, Next.js `standalone`, non-root `nextjs` user), orchestrated via `docker-compose.yml`.
- **CI/CD**: `.github/workflows/frontend-ci.yml`, `.github/workflows/backend-ci.yml`, and `.github/workflows/backend-deploy-aks.yml` (Azure OIDC + ACR + Entra ID `aks-set-context` + namespace-scoped `Role/taskflow-deployer` + automatic rollback).
- **Production Targets**:
  - **Frontend**: Netlify Free plan (`https://taskflow-kirusigan.netlify.app`, Next.js SSR runtime proxy `/api/[...path]` with `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`).
  - **Backend**: Azure Kubernetes Service (`taskflow-aks`, East Asia, `1 × Standard_D2as_v4`, `2` replicas, HPA `2–4`, Traefik Standard Load Balancer + `cert-manager` Let's Encrypt HTTPS at `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`). Note: single-node cluster provides pod-level rolling updates rather than node-level HA.
  - **Database**: Neon PostgreSQL production branch (`ep-wispy-heart-bihzet6t` / `-pooler`, expiration: Never).

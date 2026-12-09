# Development Progress — TaskFlow

## Current Status
- **Phase**: Phase 1 — Project Foundation, Backend and Database (Code Complete; Neon DB Verification Pending)
- **Latest Commit**: `#15` (`0b30f8b`) — pending `#16` documentation commit
- **Current Blockers**:
  1. **Neon PostgreSQL credentials not yet provided**: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_FLYWAY_URL`, and `JWT_SECRET` are needed locally (`.env`) to verify live Neon PostgreSQL connectivity, Flyway migration execution, `TaskflowBackendApplicationTests`, and live HTTP API calls.
  2. **GitHub remote**: Local Git repository is initialized on `main`; remote `origin` for `zenone-labs-fullstack-task-kirusigan` has not been configured yet.

## Completed Features
1. **Project Governance & Monorepo Structure**: `PROJECT_RULES.md`, `REQUIREMENTS_CHECKLIST.md`, `DEVELOPMENT_PROGRESS.md`, `.gitignore` (excluding `*.pdf` and `.env`), `README.md`.
2. **Next.js Frontend Foundation**: Initialized in `frontend/` with TypeScript, Tailwind CSS, ESLint, and App Router.
3. **Spring Boot Backend Foundation**: Initialized in `backend/` with Spring Boot `4.2.0`, Java `21 LTS`, Maven Wrapper, Web, Security, Data JPA, Validation, Flyway, PostgreSQL Driver, Actuator, `jjwt` (`0.12.6`), and `springdoc-openapi-starter-webmvc-ui` (`2.8.5`).
4. **Neon & Flyway Configuration**: Configured `application.yml`, `.env.example`, HikariCP pooling, UTC Hibernate timestamps, `ddl-auto: validate`, and `V1__init_schema.sql` (`users` and `tasks` tables, FK, constraints, indexes).
5. **Authentication & Security**:
   - `User` entity & `UserRepository`
   - `AuthController` (`POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/csrf`)
   - `AuthService` with BCrypt hashing, duplicate email handling, password match check, and HttpOnly JWT cookies
   - `JwtService`, `JwtAuthenticationFilter` (cookie + Bearer support), `AuthRateLimitFilter`, `SecurityConfig` (CSRF protection for cookie-authenticated mutations, security headers, restricted CORS)
6. **Task Management APIs**:
   - `Task`, `TaskStatus`, `TaskRepository`, `TaskMapper`, DTOs (`TaskRequest`, `TaskResponse`, `TaskPageResponse`, `TaskStatsResponse`)
   - `TaskController` & `TaskService` (`POST /tasks`, `GET /tasks`, `GET /tasks/{id}`, `PUT /tasks/{id}`, `DELETE /tasks/{id}`, `GET /tasks/stats`)
   - Ownership validation via `@AuthenticationPrincipal UUID`, status filtering, title/description search, pagination, allowed-sort-field validation, and overdue detection.
7. **Error Handling, OpenAPI & Health**:
   - `GlobalExceptionHandler` (`@RestControllerAdvice` returning RFC 9457 `ProblemDetail`)
   - `OpenApiConfig` (`/swagger-ui.html`, `/v3/api-docs`)
   - `HealthController` (`GET /health`)

## Architecture Summary
- Monorepo: `frontend/` (Next.js App Router) + `backend/` (Spring Boot modular monolith: `auth`, `user`, `task`, `security`, `config`, `common`).
- Database: Neon PostgreSQL only (`SPRING_DATASOURCE_URL` pooled runtime + `SPRING_FLYWAY_URL` direct migration).

## Available API Endpoints
| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Safe service health status |
| `GET` | `/auth/csrf` | Public | Initialize `XSRF-TOKEN` cookie |
| `POST` | `/auth/register` | Public | Register user & set HttpOnly `taskflow_token` cookie |
| `POST` | `/auth/login` | Public | Authenticate user & set HttpOnly `taskflow_token` cookie |
| `POST` | `/auth/logout` | Public | Clear `taskflow_token` cookie |
| `GET` | `/auth/me` | Authenticated | Return current user profile |
| `GET` | `/tasks` | Authenticated | List tasks (`status`, `search`, `page`, `size`, `sortBy`, `sortDir`) |
| `GET` | `/tasks/stats` | Authenticated | Get total, status counts, and overdue count |
| `GET` | `/tasks/{id}` | Authenticated | Get single owned task |
| `POST` | `/tasks` | Authenticated | Create new task for authenticated user |
| `PUT` | `/tasks/{id}` | Authenticated | Update owned task fields and status |
| `DELETE` | `/tasks/{id}` | Authenticated | Delete owned task |

## Authentication Flow (Frontend Integration Instructions)
1. Call `GET /auth/csrf` (or proxy `/api/auth/csrf`) to obtain the `XSRF-TOKEN` cookie if needed before cookie-authenticated mutations.
2. Submit credentials to `POST /auth/register` or `POST /auth/login` with `credentials: "include"`.
3. Backend sets the `HttpOnly` `taskflow_token` cookie (`SameSite=Lax` in local/same-origin proxy; `Secure=true` in production).
4. All subsequent state-changing requests (`POST`, `PUT`, `DELETE`) carrying the auth cookie must include the `X-XSRF-TOKEN` header matching the `XSRF-TOKEN` cookie.
5. In Next.js (Phase 2), configure a same-origin `/api/*` proxy (Next.js rewrites or route handlers) forwarding cookies to the Spring Boot backend so `SameSite=Lax` works seamlessly across Vercel and Render.

## Actual Test Results (`./mvnw.cmd package`)
- `AuthControllerTest`: 5 passed, 0 failed, 0 skipped
- `AuthServiceTest`: 6 passed, 0 failed, 0 skipped
- `JwtServiceTest`: 2 passed, 0 failed, 0 skipped
- `SecurityFilterChainTest`: 6 passed, 0 failed, 0 skipped
- `TaskControllerTest`: 8 passed, 0 failed, 0 skipped
- `TaskServiceTest`: 10 passed, 0 failed, 0 skipped
- `TaskflowBackendApplicationTests`: 1 skipped (`@EnabledIfEnvironmentVariable(named = "SPRING_DATASOURCE_URL", matches = ".+")`)
- **Total**: 38 tests run — **37 passed**, **0 failed**, **0 errors**, **1 skipped** (Neon DB context test pending credentials).
- **Packaging**: `backend/target/taskflow-backend-0.0.1-SNAPSHOT.jar` built successfully (`BUILD SUCCESS`).

## Git Commit History
- `7d3853d` `#1, initialize project structure and development rules`
- `722633c` `#2, initialize Next.js frontend`
- `c1a785f` `#3, initialize Spring Boot backend`
- `1fd881d` `#4, configure Neon PostgreSQL and Flyway migrations`
- `a0a10cc` `#5, implement user entity and repository`
- `c50c85e` `#6, implement authentication, JWT security, and error handling`
- `1d9e741` `#7, implement task entity, repository, DTOs, and mapper`
- `d57e79b` `#8, implement task creation API`
- `d4c2603` `#9, implement task retrieval API with filtering, search, pagination, and sorting`
- `e0e3823` `#10, implement task update API`
- `3174fc4` `#11, implement task deletion API`
- `36a6cae` `#12, implement task statistics API`
- `9c2f225` `#13, configure Swagger OpenAPI and public health endpoint`
- `9b87119` `#14, enhance CSRF protection, security headers, and auth rate limiting`
- `0b30f8b` `#15, add auth, JWT, and security unit and MockMvc tests`

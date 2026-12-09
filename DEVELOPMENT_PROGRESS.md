# Development Progress — TaskFlow

## Current Status
- **Phase**: Phase 1 — Project Foundation, Backend and Database (**Live Verified against Neon PostgreSQL**)
- **Latest Code Commit**: `#20` (`60cc6a3`) — pending `#21` documentation commit
- **Current Blockers**:
  1. **Isolated Neon Testing Branch**: `TaskflowBackendApplicationTests` is intentionally gated on an OS `SPRING_DATASOURCE_URL` environment variable so database-modifying `@SpringBootTest` runs do not target the development Neon database. A dedicated Neon testing branch URL/credentials will enable automated DB integration tests in CI/Phase 3.
  2. **GitHub Remote**: Local commits are on `main`; remote `origin` (`zenone-labs-fullstack-task-kirusigan`) has not been pushed yet.

## Completed & Verified Features
1. **Project Governance & Monorepo Structure**: `PROJECT_RULES.md`, `REQUIREMENTS_CHECKLIST.md`, `DEVELOPMENT_PROGRESS.md`, `.gitignore`, `README.md`.
2. **Next.js Frontend Foundation**: `frontend/` initialized with Next.js App Router, TypeScript, Tailwind CSS, ESLint.
3. **Spring Boot Backend Foundation**: `backend/` with Spring Boot `4.2.0`, Java `21 LTS`, Maven Wrapper, `jjwt` `0.12.6`, `springdoc-openapi-starter-webmvc-ui` `2.8.5`.
4. **Neon PostgreSQL & Flyway Integration (Live Verified)**:
   - Automatic `.env` loading (`spring.config.import: optional:file:.env[.properties]...`), `PORT` & `FRONTEND_URL` support.
   - `Flyway` validated and applied `V1__init_schema.sql` against direct Neon endpoint (`PostgreSQL 18.7`, schema `public` at version `1`).
   - `HikariPool-1` connected to pooled Neon endpoint (`sslmode=require`) and Hibernate `ddl-auto: validate` passed.
5. **Authentication & Security (Live Verified)**:
   - `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/csrf`.
   - BCrypt password hashing, `HttpOnly` JWT cookie (`taskflow_token`), `XSRF-TOKEN` / `X-XSRF-TOKEN` CSRF protection for cookie-authenticated mutations (with `NullAuthenticatedSessionStrategy` preventing stateless CSRF rotation), `accessDeniedHandler` returning RFC 9457 JSON `403`, `UserRepository`-backed `UserDetailsService`, IP rate limiting, and security headers.
6. **Task Management APIs (Live Verified)**:
   - `POST /tasks`, `GET /tasks`, `GET /tasks/{id}`, `PUT /tasks/{id}`, `DELETE /tasks/{id}`, `GET /tasks/stats`.
   - Dynamic JPA `Specification<Task>` filtering (`status`, case-insensitive `search` on title/description — fixing PostgreSQL `lower(bytea)` null parameter typing), pagination, sort-field allowlist, overdue detection, user-specific dashboard stats, strict cross-user ownership isolation (`404 Not Found`), and Neon persistence verified across backend restart.

## Live Verification Summary (`http://localhost:8080` + Neon `neondb`)
- `GET /health` -> `200 OK` (`{"status":"UP","service":"taskflow-backend"}`)
- `GET /v3/api-docs` & `GET /swagger-ui/index.html` -> `200 OK` (OpenAPI `3.1.0`)
- Unauthenticated `GET /tasks` -> `401 Unauthorized`
- `POST /auth/register` -> `201 Created` (`HttpOnly` cookie set); duplicate email -> `409 Conflict`
- Invalid `POST /auth/login` -> `401 Unauthorized`
- Cookie mutation without `X-XSRF-TOKEN` -> `403 Forbidden` (ProblemDetail JSON)
- `POST /auth/logout` -> clears session (`GET /auth/me` -> `401`); `POST /auth/login` restores `GET /auth/me`
- Validation (`POST /tasks` with blank title) -> `400 Bad Request`
- `POST /tasks`, `GET /tasks` (with/without `search`, `status`, pagination, sorting), `GET /tasks/{id}`, `PUT /tasks/{id}`, `GET /tasks/stats` (`overdue=1`), `DELETE /tasks/{id}` -> all verified
- Cross-user `GET`/`PUT`/`DELETE` by a second user -> `404 Not Found`
- Restart persistence: stopped and restarted Spring Boot; verified updated task persisted in Neon PostgreSQL, then deleted disposable smoke task.

## Automated Test & Build Results
Command: `.\mvnw.cmd clean test` and `.\mvnw.cmd package -DskipTests`
- `AuthControllerTest`: 5 passed, 0 failed, 0 skipped
- `AuthServiceTest`: 6 passed, 0 failed, 0 skipped
- `JwtServiceTest`: 2 passed, 0 failed, 0 skipped
- `SecurityFilterChainTest`: 7 passed (including consecutive CSRF cookie mutations), 0 failed, 0 skipped
- `TaskControllerTest`: 8 passed, 0 failed, 0 skipped
- `TaskServiceTest`: 10 passed, 0 failed, 0 skipped
- `TaskflowBackendApplicationTests`: 1 skipped (awaiting isolated Neon testing branch env var)
- **Total**: 38 tests — **37 passed**, **0 failed**, **0 errors**, **1 skipped**
- **JAR Package**: `backend/target/taskflow-backend-0.0.1-SNAPSHOT.jar` (`BUILD SUCCESS`)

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
- `c7e1f25` `#16, update Phase 1 requirements checklist and development progress`
- `d4a593b` `#17, configure Spring Boot env loading, PORT, and FRONTEND_URL support`
- `ac975a8` `#18, fix 403 ProblemDetail handling, profile config, and UserDetailsService bean`
- `ce10b4c` `#19, prevent CSRF token rotation on stateless JWT requests`
- `60cc6a3` `#20, fix PostgreSQL lower(bytea) filter query using JPA Specifications`

# Requirements Checklist — TaskFlow

*Primary source of truth: ZenOne Labs Full Stack Developer Internship Assessment (5 pages)*

## Phase 1: Project Foundation, Backend & Database — Verified
- **Frontend Foundation**: Next.js (App Router, TypeScript, Tailwind CSS) initialized in `frontend/`.
- **Backend Stack**: Spring Boot `4.2.0`, Java `21 LTS`, Maven Wrapper, `springdoc-openapi-starter-webmvc-ui` `2.8.5`, `jjwt` `0.12.6`, PostgreSQL JDBC `42.7.14`, Flyway (`backend/`).
- **Neon PostgreSQL & Migrations**:
  - [x] Connected to Neon PostgreSQL (`neondb`, `ap-southeast-1`) over SSL (`sslmode=require`)
  - [x] Pooled runtime endpoint (`HikariPool-1`) and direct migration endpoint (`FlywayExecutor`) verified
  - [x] `V1__init_schema.sql` executed and validated (`users` and `tasks` tables, PKs, FKs, unique email, status check constraint, indexes)
  - [x] Hibernate `ddl-auto: validate` passed on startup (`PostgreSQLDialect`, PostgreSQL `18.7`)
- **Authentication & Security (Live Verified)**:
  - [x] `GET /auth/csrf` (initializes `XSRF-TOKEN` cookie)
  - [x] `POST /auth/register` (`201 Created`, duplicate email -> `409 Conflict`, BCrypt hashing, `HttpOnly` cookie)
  - [x] `POST /auth/login` (`200 OK`, invalid credentials -> `401 Unauthorized`)
  - [x] `GET /auth/me` (session restoration; `401` after logout)
  - [x] `POST /auth/logout` (clears `taskflow_token` cookie)
  - [x] Cookie-mutation CSRF enforcement (`403 Forbidden` without `X-XSRF-TOKEN`, `201`/`200`/`204` with valid token, no token rotation across consecutive stateless requests)
  - [x] Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), rate limiting, restricted CORS
- **Task Management APIs (Live Verified)**:
  - [x] `POST /tasks` (creates task under `@AuthenticationPrincipal UUID`, validation errors -> `400`)
  - [x] `GET /tasks` (status filtering, case-insensitive title/description search, pagination, sorting)
  - [x] `GET /tasks/{id}` (single owned task retrieval)
  - [x] `PUT /tasks/{id}` (updates title, description, status, dueDate)
  - [x] `DELETE /tasks/{id}` (`204 No Content`)
  - [x] `GET /tasks/stats` (total, `todo`, `inProgress`, `completed`, and `overdue` counts)
  - [x] Cross-user task isolation (`GET`, `PUT`, `DELETE` by User B on User A's task -> `404 Not Found`)
  - [x] Database persistence verified across backend restart
- **Documentation & Packaging**:
  - [x] Swagger UI (`/swagger-ui/index.html`) and OpenAPI (`/v3/api-docs`, OpenAPI `3.1.0`) verified `200 OK`
  - [x] Safe public health endpoint (`GET /health` -> `200 OK`, `{"status": "UP"}`)
  - [x] Unit & MockMvc tests (`mvnw.cmd clean test`: 38 tests — 37 passed, 0 failed, 0 errors, 1 skipped)
  - [x] Production JAR packaged (`mvnw.cmd package` -> `BUILD SUCCESS`)

## Remaining Isolated Neon Testing Branch Check
- [ ] Run `TaskflowBackendApplicationTests` against a separate isolated Neon testing branch (currently skipped via `@EnabledIfEnvironmentVariable(named = "SPRING_DATASOURCE_URL", matches = ".+")` so development data is never modified by automated integration tests).

## Upcoming Phases
- **Phase 2 (Dec 10, 2026)**: Next.js frontend UI, React Hook Form + Zod, TanStack Query, same-origin API proxy, full-stack integration
- **Phase 3 (Dec 11, 2026)**: End-to-end Playwright tests, Docker setup, final README updates (all coding finishes Dec 11, 11:59 PM SLT)
- **Phase 4 (Dec 12, 2026)**: Production deployment (Vercel + Render + Neon) and public GitHub repository submission (`zenone-labs-fullstack-task-kirusigan`)

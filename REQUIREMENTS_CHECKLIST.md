# Requirements Checklist — TaskFlow

*Primary source of truth: ZenOne Labs Full Stack Developer Internship Assessment (5 pages)*

## Mandatory Assessment Requirements
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS) — foundation initialized (`frontend/`)
- **Backend**: Spring Boot 4.2.0, Java 21 LTS, Maven Wrapper (`backend/`)
- **Database**: Neon PostgreSQL (Flyway + Hibernate `validate`)
- **Authentication System**:
  - [x] `POST /auth/register` (name, email, password, confirmPassword, duplicate email check, BCrypt)
  - [x] `POST /auth/login` (email, password, HttpOnly JWT cookie)
  - [x] `POST /auth/logout` (clear auth cookie)
  - [x] `GET /auth/me` (current authenticated user)
  - [x] `GET /auth/csrf` (CSRF token cookie initialization for browser mutations)
  - [x] JWT authentication filter, CSRF protection on cookie mutations, rate limiting, security headers
- **Task Management System**:
  - [x] Task fields: `title`, `description`, `status` (`TODO`, `IN_PROGRESS`, `COMPLETED`), `dueDate` (`LocalDate` / `DATE`)
  - [x] `POST /tasks` (create task with authenticated owner)
  - [x] `GET /tasks` (list authenticated user's tasks)
  - [x] `GET /tasks/:id` (get owned task)
  - [x] `PUT /tasks/:id` (update task & status with ownership validation)
  - [x] `DELETE /tasks/:id` (delete owned task)
  - [x] Ownership enforcement derived from `@AuthenticationPrincipal` UUID
- **Bonus & Supporting Backend Features**:
  - [x] Status filtering (`status`)
  - [x] Search by title or description (`search`)
  - [x] Pagination and sorting (`page`, `size`, `sortBy`, `sortDir`)
  - [x] Overdue task flag & user-specific statistics (`GET /tasks/stats`)
  - [x] Centralized error handling (`@RestControllerAdvice` + `ProblemDetail`)
  - [x] Swagger / OpenAPI documentation (`/swagger-ui.html`, `/v3/api-docs`)
  - [x] Safe public health endpoint (`GET /health`)
  - [x] Unit & MockMvc tests (37 passing, 1 DB-context test skipped awaiting Neon)

## Pending Phase 1 Verification (Blocked on Neon Credentials)
- [ ] Connect to Neon PostgreSQL development and testing branches
- [ ] Execute Flyway migration `V1__init_schema.sql` against Neon PostgreSQL
- [ ] Run `TaskflowBackendApplicationTests` against isolated Neon testing branch
- [ ] Start backend locally against Neon and verify live HTTP requests (including Swagger UI and PostgreSQL persistence)

## Upcoming Phases
- **Phase 2 (Dec 10, 2026)**: Next.js frontend UI, React Hook Form + Zod, TanStack Query, same-origin API proxy, full-stack integration
- **Phase 3 (Dec 11, 2026)**: End-to-end Playwright tests, Docker setup, README.md completion (all coding finishes Dec 11, 11:59 PM SLT)
- **Phase 4 (Dec 12, 2026)**: Production deployment (Vercel + Render + Neon) and public GitHub repository submission (`zenone-labs-fullstack-task-kirusigan`)

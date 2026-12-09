# Requirements Checklist — TaskFlow

*Primary source of truth: ZenOne Labs Full Stack Developer Internship Assessment (5 pages)*

## Mandatory Assessment Requirements — Mapped & Verified
1. **Authentication System (`POST /auth/register`, `POST /auth/login`, JWT/session)**:
   - [x] `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/csrf`
   - [x] BCrypt password hashing, `HttpOnly` JWT cookies, CSRF protection (`X-XSRF-TOKEN`), rate limiting (`AuthRateLimitFilter` hardened against `X-Forwarded-For` spoofing)
   - [x] Verified via `AuthServiceTest`, `AuthControllerTest`, `JwtServiceTest`, `SecurityFilterChainTest`, Vitest (`auth.test.tsx`), and Playwright E2E
2. **Task Management System (`GET /tasks`, `POST /tasks`, `PUT /tasks/:id`, `DELETE /tasks/:id`)**:
   - [x] Task fields: `title`, `description`, `status` (`TODO`, `IN_PROGRESS`, `COMPLETED`), `dueDate` (`LocalDate` / `DATE`)
   - [x] Ownership enforced via `@AuthenticationPrincipal UUID` + `findByIdAndUserId`
   - [x] Bonus features: status filtering, search, pagination, allowlisted sorting, `GET /tasks/stats`, overdue indicator
   - [x] Verified via `TaskServiceTest`, `TaskControllerTest`, live Neon API checks, Vitest (`tasks.test.tsx`), and Playwright E2E
3. **Frontend Requirements**:
   - [x] Next.js 16.5 App Router, TypeScript strict mode, Tailwind CSS v4, React Hook Form + Zod, TanStack Query
   - [x] Clean responsive UI verified at `360px`, `390px`, `768px`, `1024px`, `1440px` (0 horizontal overflow; screenshots in `docs/screenshots/`)
   - [x] Runtime same-origin proxy (`/api/[...path]/route.ts`) + accessibility skip link & Escape handling
4. **Backend & Database**:
   - [x] Spring Boot 4.2.0, Java 21 LTS, Neon PostgreSQL (`sslmode=require`), Flyway `V1__init_schema.sql`, Hibernate `validate`, Swagger UI, `/health`, RFC 9457 `ProblemDetail`
5. **Docker, CI & Documentation**:
   - [x] `frontend/Dockerfile`, `backend/Dockerfile`, `docker-compose.yml`: `docker compose config -q` and `docker compose build` passed for both images
   - [x] `.github/workflows/frontend-ci.yml` (`success`) and `.github/workflows/backend-ci.yml` (`success`) verified on GitHub Actions
   - [x] `README.md`, `docs/DEPLOYMENT.md`, `docs/TECHNICAL_WALKTHROUGH.md`, `render.yaml`, `application-prod.yml`, `application-test.yml`
   - [x] Public GitHub repository connected & pushed: `https://github.com/kirusigan03/zenone-labs-fullstack-task-kirusigan.git`
   - [x] Git hygiene verified: commits `#1`–`#54` follow `#<task-number>, <short description>`, no `.env`, `.env.local`, `*.pdf`, or secrets in tracked files or Git history

## Remaining Blockers / External Prerequisites
- [ ] **Refresh Neon Password (`backend/.env`)**: Neon currently returns `SQL State 28P01: password authentication failed for user 'neondb_owner'` (reproduced in both Docker container and direct Windows `mvnw.cmd spring-boot:run`), blocking `docker compose up -d` container health + containerized Playwright verification until the current Neon password is updated in `backend/.env`.
- [ ] **Isolated Neon Testing Branch**: Provide `TEST_DATASOURCE_URL` and `TEST_*` secrets locally and in GitHub Secrets so `TaskflowBackendApplicationTests` (`1 skipped` out of `39`) runs against an isolated testing branch.
- [ ] **Phase 4 Production Deployment (December 12, 2026)**: Deploy to Vercel + Render + Neon and populate live URLs & demo credentials in `README.md`.

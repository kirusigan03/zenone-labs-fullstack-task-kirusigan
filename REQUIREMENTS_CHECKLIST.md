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
   - [x] `frontend/Dockerfile`, `backend/Dockerfile`, `docker-compose.yml` (`docker compose config -q` validated; runtime build blocked on stopped Docker Desktop daemon)
   - [x] `.github/workflows/frontend-ci.yml` and `.github/workflows/backend-ci.yml`
   - [x] `README.md`, `render.yaml`, `docs/DEPLOYMENT.md`, `application-prod.yml`, `application-test.yml`
   - [x] Git hygiene verified: commits `#1`–`#51` follow `#<task-number>, <short description>`, no `.env`, `.env.local`, `*.pdf`, or secrets in tracked files or Git history

## Remaining External / Phase 4 Items
- [ ] Start Docker Desktop daemon to execute `docker compose build` / `docker compose up -d` (if local container smoke check is desired).
- [ ] Provide isolated Neon testing branch secrets (`TEST_DATASOURCE_URL`, etc.) to run `TaskflowBackendApplicationTests` (currently `1 skipped` out of `39` backend tests).
- [ ] Create/connect public GitHub repository `zenone-labs-fullstack-task-kirusigan` and push `main` (`gh` CLI not installed; no remote configured yet).
- [ ] Phase 4 Production Deployment on December 12, 2026 (Vercel + Render + Neon, and populate live URLs & demo credentials in `README.md`).

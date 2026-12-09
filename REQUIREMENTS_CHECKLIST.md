# Requirements Checklist — TaskFlow

*Primary source of truth: ZenOne Labs Full Stack Developer Internship Assessment (5 pages)*

## Phase 1: Project Foundation, Backend & Database — Verified
- **Backend Stack**: Spring Boot `4.2.0`, Java `21 LTS`, Maven Wrapper, `springdoc-openapi-starter-webmvc-ui` `2.8.5`, `jjwt` `0.12.6`, PostgreSQL JDBC `42.7.14`, Flyway (`backend/`).
- **Neon PostgreSQL & Migrations**:
  - [x] Connected to Neon PostgreSQL (`neondb`, `ap-southeast-1`) over SSL (`sslmode=require`)
  - [x] Pooled runtime endpoint (`HikariPool-1`) and direct migration endpoint (`FlywayExecutor`) verified
  - [x] `V1__init_schema.sql` executed and validated (`users` and `tasks` tables, PKs, FKs, unique email, status check constraint, indexes)
  - [x] Hibernate `ddl-auto: validate` passed on startup
- **Backend APIs & Security**:
  - [x] `GET /auth/csrf`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
  - [x] `POST /tasks`, `GET /tasks`, `GET /tasks/{id}`, `PUT /tasks/{id}`, `DELETE /tasks/{id}`, `GET /tasks/stats`
  - [x] Cross-user ownership enforcement (`404 Not Found`), CSRF on cookie mutations, rate limiting, RFC 9457 `ProblemDetail` errors
  - [x] Swagger UI (`/swagger-ui/index.html`) and `GET /health`
  - [x] Unit & MockMvc tests (`mvnw.cmd clean test`: 38 tests — 37 passed, 0 failed, 0 errors, 1 skipped)

## Phase 2: Frontend & Full-Stack Integration — Verified
- **Frontend Stack**: Next.js `16.5.1` (App Router, Turbopack), TypeScript `strict: true`, Tailwind CSS v4, Radix Dialog + shadcn-style UI primitives, Lucide React, React Hook Form, Zod v4, TanStack Query v5, Sonner, Vitest + React Testing Library, Playwright.
- **Design System & Architecture**:
  - [x] Polished light theme (`#F8FAFC` background, `#FFFFFF` surface, `#4F46E5` primary, `#0F172A` text, `#E2E8F0` borders, Inter / Geist Mono, reduced-motion support)
  - [x] Feature-based modules (`features/auth`, `features/tasks`, `features/dashboard`, `components/ui`, `components/layout`, `lib`, `types`, `hooks`)
- **Backend Proxy & Authentication Integration**:
  - [x] Same-origin `/api/*` rewrite proxy in `frontend/next.config.ts` (`BACKEND_URL`) and `frontend/.env.example`
  - [x] Typed CSRF-aware `apiRequest` client (`credentials: "include"`, automatic `X-XSRF-TOKEN` header + single 403 retry, RFC 9457 `ApiError`, 401 redirect)
  - [x] No JWT tokens in `localStorage` or `sessionStorage`; query caches cleared on logout and user switch
  - [x] Separate `/login` and `/register` screens with inline Zod validation, password visibility toggles, duplicate/invalid credential feedback, and loading states
  - [x] Protected `(dashboard)` routes with session restoration across browser refresh
- **Dashboard & Task Management UI**:
  - [x] Responsive `AppShell` (desktop sidebar + mobile collapsible header, user profile summary, active nav states, logout)
  - [x] Dashboard statistics (`GET /tasks/stats`: Total, To Do, In Progress, Completed, Overdue) with loading skeletons and retry
  - [x] Responsive task list (desktop table + mobile cards) with timezone-safe `YYYY-MM-DD` date formatting and accessible overdue indicator
  - [x] Reusable `TaskFormDialog` for creation (`POST /tasks`) and editing (`PUT /tasks/{id}`), preserving entered values on error
  - [x] Inline task status updates (`TODO` / `IN_PROGRESS` / `COMPLETED`) preserving all other task fields
  - [x] `DeleteTaskDialog` confirmation modal with task title warning and safe pagination adjustment
  - [x] Debounced search, status filter, allowed sort controls (`createdAt`, `dueDate`, `updatedAt`, `title`), direction toggle, pagination, and page-size selector
- **Frontend Automated & Browser Verification**:
  - [x] Vitest + React Testing Library (`npm test`: 2 files, 15/15 passed)
  - [x] TypeScript (`npm run typecheck`: 0 errors) & ESLint (`npm run lint`: 0 errors)
  - [x] Next.js production build (`npm run build`: compiled & generated all routes)
  - [x] Real browser Playwright E2E (`tests/e2e/taskflow.spec.ts`: 1 passed against live Next.js + Spring Boot + Neon PostgreSQL)
  - [x] Visual & responsive check across `360px`, `390px`, `768px`, `1024px`, `1440px` (0 horizontal overflow; screenshots captured in `docs/screenshots/`)

## Outstanding Items (Carried Forward)
- [ ] Run `TaskflowBackendApplicationTests` against a separate isolated Neon testing branch (currently skipped via `@EnabledIfEnvironmentVariable` so development data is never modified).
- [ ] Configure GitHub remote (`zenone-labs-fullstack-task-kirusigan`) and push commits.

## Upcoming Phases
- **Phase 3 (Dec 11, 2026)**: Final QA, Docker & Docker Compose setup, and complete documentation (all coding finishes Dec 11, 11:59 PM SLT).
- **Phase 4 (Dec 12, 2026)**: Production deployment (Vercel + Render + Neon) and public submission.

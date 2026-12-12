# Requirements Checklist — TaskFlow

*Primary source of truth: ZenOne Labs Full Stack Developer Internship Assessment (5 pages) + Approved Feature Enhancements (`PROJECT_RULES.md` Rule 13)*

## Mandatory Assessment Requirements — Mapped & Verified
1. **Authentication System (`POST /auth/register`, `POST /auth/login`, JWT/session)**:
   - [x] `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/csrf`
   - [x] BCrypt password hashing, `HttpOnly` JWT cookies, CSRF protection (`X-XSRF-TOKEN`), rate limiting (`AuthRateLimitFilter` hardened against `X-Forwarded-For` spoofing)
   - [x] Verified via `AuthServiceTest`, `AuthControllerTest`, `JwtServiceTest`, `SecurityFilterChainTest`, Vitest (`auth.test.tsx`), and Playwright E2E
2. **Task Management System (`GET /tasks`, `POST /tasks`, `PUT /tasks/:id`, `DELETE /tasks/:id`)**:
   - [x] Task fields: `title`, `description`, `status` (`TODO`, `IN_PROGRESS`, `COMPLETED`), `priority` (`LOW`, `MEDIUM`, `HIGH`), `dueDate` (`LocalDate` / `DATE`)
   - [x] Ownership enforced via `@AuthenticationPrincipal UUID` + `findByIdAndUserId`
   - [x] Filtering, search, pagination, allowlisted sorting (including semantic priority ranking), date-range queries (`dueFrom`/`dueTo`), `GET /tasks/stats`, overdue indicator
   - [x] Verified via `TaskServiceTest`, `TaskControllerTest`, live Neon API checks, Vitest (`tasks.test.tsx`), and Playwright E2E
3. **Frontend Requirements**:
   - [x] Next.js 16.5 App Router, TypeScript strict mode, Tailwind CSS v4, React Hook Form + Zod, TanStack Query, `@dnd-kit/core`
   - [x] Clean responsive UI verified at `360px`, `390px`, `768px`, `1024px`, `1440px` (0 horizontal overflow; 12 desktop/mobile screenshots in `docs/screenshots/`)
   - [x] Runtime same-origin proxy (`/api/[...path]/route.ts`) + accessibility skip link & Escape handling + Next.js dev indicator disabled
4. **Approved Enhancement Features (Rule 13 — Implemented & Verified)**:
   - [x] **Task Priority**: `TaskPriority` enum, Flyway `V2__add_task_priority.sql`, filtering + semantic `HIGH`/`MEDIUM`/`LOW` sorting, badges across all views (`#62`)
   - [x] **Kanban Board (`/board`)**: 3 status columns, `@dnd-kit/core` full-card + handle drag-and-drop across all 6 transitions, `MouseSensor` + `TouchSensor` + column-snapping `KeyboardSensor`, accessible `<select>` fallback, bounded per-column pagination, optimistic updates + error rollback (`#63`, `#69`, `#70`, `#71`)
   - [x] **Calendar View (`/calendar`)**: Monthly grid, Today/month navigation, `dueFrom`/`dueTo` server queries, overflow indicator, selected-date panel, prefilled task creation (`#64`)
   - [x] **Dashboard Analytics (`/dashboard`)**: Completion rate progress bar, SVG status donut chart + legend, horizontal priority bar breakdown, bounded 7-day upcoming & overdue panels (`#65`)
   - [x] **Profile Settings (`/settings`)**: `PATCH /users/me` name updates, `PUT /users/me/password` (rate-limited), Flyway `V3__add_user_token_version.sql` revoking prior JWT sessions on password change (`#66`)
5. **Backend, Database & Isolated Testing**:
   - [x] Spring Boot 4.2.0, Java 21 LTS, Neon PostgreSQL (`sslmode=require`), Flyway `V1`–`V3`, Hibernate `validate`, Swagger UI, `/health`, RFC 9457 `ProblemDetail`
   - [x] Development Neon PostgreSQL `testing` branch (`ep-solitary-dust-bixx3pla`) verified at Flyway schema `v3`, Hibernate schema validation passed, live API & container runtime verified
   - [x] Isolated Neon integration-testing child branch (`ep-super-truth-bislte7d` / `-pooler`) verified at Flyway schema `v3`: **55/55 backend tests passed, 0 failed, 0 errors, 0 skipped** and JAR packaged (`BUILD SUCCESS`)
6. **Docker, CI & Documentation**:
   - [x] `frontend/Dockerfile`, `backend/Dockerfile`, `docker-compose.yml`: `docker compose config -q`, `docker compose build`, `docker compose up -d`, `docker compose ps` (`zenone-backend-1` & `zenone-frontend-1` healthy), and containerized Playwright E2E (`1 passed` across all routes & mobile/desktop viewports) verified
   - [x] Frontend `npm run typecheck`, `npm run lint`, `npm test` (`26/26` Vitest), `npm run build`, and Playwright E2E (`1 passed`, zero hydration warnings/errors in clean Chromium) verified
   - [x] `.github/workflows/frontend-ci.yml` and `.github/workflows/backend-ci.yml` verified on GitHub Actions
   - [x] `README.md`, `docs/DEPLOYMENT.md`, `docs/TECHNICAL_WALKTHROUGH.md`, `render.yaml`, `application-prod.yml`, `application-test.yml`
   - [x] Public GitHub repository connected & pushed: `https://github.com/kirusigan03/zenone-labs-fullstack-task-kirusigan.git`
   - [x] Git hygiene verified: sequential commits follow `#<task-number>, <short description>`, no `.env`, `.env.local`, `*.pdf`, or secrets in tracked files or Git history

## Remaining Blockers / External Prerequisites
- [x] **Isolated Neon Integration-Testing Branch (`backend/.env` local testing)**: Verified on dedicated branch `ep-super-truth-bislte7d` (`55/55` backend tests passing, `0` skipped).
- [x] **Phase 4 Production Backend (AKS Live & Verified)**: `taskflow-aks` (`East Asia`, `Free`, `1 × Standard_D2as_v4`, Ephemeral `32 GiB`), Traefik Standard LoadBalancer + `cert-manager` Let's Encrypt HTTPS (`https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`), `2/2` Running pods, HPA (`2–4`), production Neon `ep-wispy-heart-bihzet6t` (`V1`–`V3` validated), live HTTPS CRUD/security/isolation smoke tests passed, and Azure OIDC workflow (`#76`, `#77`, `#79`) added.
- [x] **GitHub Actions Secrets & Azure OIDC CD**: `TEST_*` secrets (`ep-super-truth-bislte7d`) and Azure OIDC (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_AKS_CD_ENABLED=true`) configured and verified (`Backend CI` `55/55` passed, `Frontend CI` passed, `Backend Deploy AKS` `48973464271` passed).
- [x] **Netlify Frontend Deployment & Production E2E**: Live at `https://taskflow-kirusigan.netlify.app` (`taskflow-kirusigan`, Free plan, `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`), `APP_CORS_ALLOWED_ORIGINS` updated on AKS (`#86`), full production Playwright E2E (`1 passed`) & HTTP security verification passed, demo account (`demo@taskflow.app` / `DemoPassword123!`) seeded and verified, and `README.md` / docs updated. (Optional follow-up: link GitHub App in Netlify UI for push-on-commit builds; currently deployed cleanly via `netlify-git`.)

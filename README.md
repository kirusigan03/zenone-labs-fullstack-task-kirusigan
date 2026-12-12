# TaskFlow

A full-stack task management web application built for the **ZenOne Labs Full Stack Developer Internship Assessment**, featuring a Next.js App Router frontend, a Spring Boot 4 (Java 21) modular monolith backend, and Neon serverless PostgreSQL.

## Features

- **Secure Authentication & Session Management**: User registration, login, session restoration (`GET /auth/me`), and logout using BCrypt password hashing and `HttpOnly` JWT cookies.
- **CSRF & Abuse Protection**: Cookie-authenticated mutations protected with `XSRF-TOKEN` / `X-XSRF-TOKEN` validation, IP-based authentication rate limiting, strict security headers, and restricted CORS.
- **User-Scoped Task CRUD & Priorities**: Create, view, edit, update status (`TODO`, `IN_PROGRESS`, `COMPLETED`), prioritize (`LOW`, `MEDIUM`, `HIGH`), and delete tasks with strict server-side ownership enforcement (`@AuthenticationPrincipal UUID`).
- **Kanban Board (`/board`)**: Drag-and-drop workflow across To Do, In Progress, and Completed columns using `@dnd-kit/core`, accessible non-drag status controls, bounded column loading, and optimistic rollback on failure.
- **Calendar View (`/calendar`)**: Monthly due-date grid backed by `dueFrom`/`dueTo` date-range queries, month/Today navigation, selected-date task inspector, overflow badges, and date-prefilled task creation.
- **Dashboard Analytics (`/dashboard`)**: Completion rate progress bar, SVG status distribution donut chart with accessible legend, horizontal priority breakdown, and bounded 7-day upcoming deadline and overdue panels.
- **Profile Settings (`/settings`)**: Full-name updates (`PATCH /users/me`) and rate-limited password changes (`PUT /users/me/password`) backed by `token_version` JWT session revocation.
- **Search, Filtering, Sorting & Pagination**: Server-side JPA Specification filtering by status, priority, date range, and case-insensitive search, semantic priority sorting (`HIGH` > `MEDIUM` > `LOW`), and paginated responses.
- **Responsive SaaS UI**: Clean light-mode interface built with Tailwind CSS, Radix Dialog, React Hook Form, Zod, and TanStack Query, verified across `360px` to `1440px` viewports.

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16.5 (App Router), TypeScript (strict), Tailwind CSS v4, Radix Dialog, `@dnd-kit/core`, Lucide React, React Hook Form, Zod, TanStack Query, Sonner |
| **Backend** | Java 21 LTS, Spring Boot 4.2.0, Spring Web, Spring Security, Spring Data JPA, Hibernate 7, Jakarta Validation, JJWT 0.12.6, BCrypt, Flyway, Springdoc OpenAPI 2.8.5, Actuator |
| **Database** | Neon PostgreSQL (`sslmode=require`, HikariCP pooled runtime + direct Flyway migrations) |
| **Testing** | JUnit 5, Mockito, MockMvc, Vitest, React Testing Library, Playwright |
| **DevOps** | Docker, Docker Compose, GitHub Actions CI/CD (Azure OIDC), Azure Kubernetes Service (`taskflow-aks`) + ACR + Traefik + `cert-manager`, Netlify (`taskflow-kirusigan.netlify.app`) |

## Architecture

```text
Browser (Next.js UI)
   │  Same-origin HTTPS + HttpOnly JWT Cookie + X-XSRF-TOKEN
   ▼
Next.js App Router (/api/[...path] runtime proxy)
   │  Forwards requests & Set-Cookie headers to BACKEND_URL
   ▼
Azure Standard Load Balancer -> Traefik Ingress (Let's Encrypt HTTPS TLS)
   │  Routes to TaskFlow ClusterIP Service (HPA 2–4 replicas)
   ▼
AKS Spring Boot Pods (Java 21, non-root, East Asia, Ephemeral OS)
   ├── Security Filter Chain (RateLimit -> CSRF -> JWT Auth Filter w/ token_version)
   ├── Auth / User / Task Controllers & Services (Ownership & Validation)
   └── HikariCP Pool ──► Neon PostgreSQL Production Branch (Pooled Runtime)
   └── Flyway        ──► Neon PostgreSQL Production Branch (Direct Migrations)
```

## Application Screenshots

### Desktop (`1280x800` / `1440x900`)
| Login | Registration |
|---|---|
| ![Login Screen](docs/screenshots/login-desktop.png) | ![Registration Screen](docs/screenshots/register-desktop.png) |

| Dashboard & Analytics | All Tasks & Priority Filters |
|---|---|
| ![Dashboard](docs/screenshots/dashboard-desktop.png) | ![All Tasks](docs/screenshots/tasks-desktop.png) |

| Kanban Board | Calendar View |
|---|---|
| ![Kanban Board](docs/screenshots/board-desktop.png) | ![Calendar View](docs/screenshots/calendar-desktop.png) |

| Profile Settings | |
|---|---|
| ![Profile Settings](docs/screenshots/settings-desktop.png) | |

### Mobile (`390x844`)
| Mobile Dashboard | Mobile All Tasks |
|---|---|
| <img src="docs/screenshots/dashboard-mobile-390.png" alt="Mobile Dashboard" width="280" /> | <img src="docs/screenshots/tasks-mobile-390.png" alt="Mobile All Tasks" width="280" /> |

| Mobile Kanban Board | Mobile Calendar |
|---|---|
| <img src="docs/screenshots/board-mobile-390.png" alt="Mobile Kanban Board" width="280" /> | <img src="docs/screenshots/calendar-mobile-390.png" alt="Mobile Calendar" width="280" /> |

| Mobile Settings | |
|---|---|
| <img src="docs/screenshots/settings-mobile-390.png" alt="Mobile Settings" width="280" /> | |

## Project Structure

```text
ZenOne/
├── .github/workflows/       # Frontend & Backend CI workflows
├── backend/                 # Spring Boot 4.2.0 / Java 21 API
│   ├── src/main/java/com/taskflow/
│   │   ├── auth/            # Auth controller, service, DTOs
│   │   ├── user/            # User entity, repository, profile/password service & controller
│   │   ├── task/            # Task entity, priority enum, specs, mapper, service, controller
│   │   ├── security/        # JWT (with token_version), CSRF, rate limiter, SecurityConfig
│   │   ├── config/          # OpenAPI / Swagger config
│   │   └── common/          # Health controller & RFC 9457 exception handler
│   ├── src/main/resources/db/migration/
│   └── Dockerfile
├── frontend/                # Next.js App Router UI
│   ├── src/app/
│   │   ├── (auth)/          # /login, /register
│   │   ├── (dashboard)/     # /dashboard, /tasks, /board, /calendar, /settings
│   │   └── api/[...path]/   # Runtime same-origin proxy to BACKEND_URL
│   ├── src/features/        # Auth, dashboard, and task modules
│   ├── src/components/      # Layout shell & reusable UI primitives
│   ├── tests/               # Vitest unit tests & Playwright E2E suite
│   └── Dockerfile
├── docs/                    # Screenshots & deployment guide
├── infra/k8s/               # Kubernetes manifests for AKS (Deployment, Service, HPA, Ingress, TLS)
├── docker-compose.yml       # Multi-container local stack (connects to Neon)
├── render.yaml              # Render backend blueprint
├── PROJECT_RULES.md
├── REQUIREMENTS_CHECKLIST.md
└── DEVELOPMENT_PROGRESS.md
```

## Prerequisites

- **Java 21 LTS** (Maven Wrapper included in `backend/`)
- **Node.js 22+** and **npm**
- **Neon PostgreSQL** database (pooled and direct connection strings)
- **Docker & Docker Compose** (optional, for containerized execution)

## Local Development Setup

### 1. Backend (`backend/`)
1. Copy `backend/.env.example` to `backend/.env`:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
2. Populate `backend/.env` with your Neon PostgreSQL credentials and a secure 256-bit+ `JWT_SECRET`.
3. Run the Spring Boot backend:
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

### 2. Frontend (`frontend/`)
1. Copy `frontend/.env.example` to `frontend/.env.local` (`BACKEND_URL=http://localhost:8080`).
2. Install dependencies and start Next.js:
   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```
3. Open `http://localhost:3000`.

## Neon PostgreSQL Configuration

- **Environment isolation**:
  - **Development** (`SPRING_*`): Dedicated Neon development branch used by `spring-boot:run` and local Docker Compose.
  - **Integration testing** (`TEST_*`): Dedicated Neon child branch used exclusively by `@ActiveProfiles("test")` (`TaskflowBackendApplicationTests`).
  - **Production** (`SPRING_*` with `SPRING_PROFILES_ACTIVE=prod`): Dedicated production Neon branch (`ep-wispy-heart-bihzet6t` / `-pooler`, expiration: Never) used by Azure AKS (`taskflow-aks`) behind the Netlify frontend.
- **Runtime queries** use the Neon **pooled** hostname (`-pooler`) via `SPRING_DATASOURCE_URL` with `?sslmode=require` and HikariCP (`maximum-pool-size: 10`, `minimum-idle: 2`).
- **Schema migrations** use the Neon **direct** hostname via `SPRING_FLYWAY_URL` with `?sslmode=require` to avoid PgBouncer advisory-lock conflicts.
- Hibernate runs with `ddl-auto: validate` and UTC JDBC timestamps.

## Environment Variable Reference

### Backend (`backend/.env.example`)
| Variable | Purpose |
|---|---|
| `SPRING_DATASOURCE_URL` | Neon pooled JDBC URL (`?sslmode=require`) |
| `SPRING_DATASOURCE_USERNAME` | Neon database username |
| `SPRING_DATASOURCE_PASSWORD` | Neon database password |
| `SPRING_FLYWAY_URL` | Neon direct JDBC URL (`?sslmode=require`) |
| `SPRING_FLYWAY_USER` | Neon migration username |
| `SPRING_FLYWAY_PASSWORD` | Neon migration password |
| `JWT_SECRET` | Cryptographically random 256-bit+ signing key |
| `JWT_EXPIRATION_MS` | JWT lifetime in milliseconds (default `86400000`) |
| `SPRING_PROFILES_ACTIVE` | `dev` locally, `prod` in production |
| `PORT` | HTTP server port (default `8080`) |
| `FRONTEND_URL` / `APP_CORS_ALLOWED_ORIGINS` | Allowed CORS origin(s) |
| `APP_COOKIE_SECURE` | `false` locally, `true` in production HTTPS |
| `APP_COOKIE_SAME_SITE` | `Lax` (compatible with same-origin proxy) |
| `FORWARD_HEADERS_STRATEGY` | `none` locally, `framework` behind reverse proxies |

### Frontend (`frontend/.env.example`)
| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Spring Boot API base URL read at runtime by `/api/[...path]` |

## Database Migrations

Flyway executes versioned SQL migrations from `backend/src/main/resources/db/migration/`:
- `V1__init_schema.sql`: Creates `users` and `tasks` tables with UUID primary keys, unique email constraint, foreign key cascade, status check constraint (`TODO`, `IN_PROGRESS`, `COMPLETED`), UTC timestamps, `DATE` due dates, and composite ownership indexes (`idx_tasks_user_id`, `idx_tasks_user_status`, `idx_tasks_user_due_date`, `idx_tasks_user_created_at`).
- `V2__add_task_priority.sql`: Adds `priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'` (`LOW`, `MEDIUM`, `HIGH` check constraint) and composite index `idx_tasks_user_priority`.
- `V3__add_user_token_version.sql`: Adds `token_version INTEGER NOT NULL DEFAULT 0` to `users` for stateless JWT session invalidation on password change.

## Docker Setup

Ensure `backend/.env` is configured with your Neon credentials, then build and run the frontend and backend containers (no local database container is used):

```bash
docker compose config
docker compose build
docker compose up -d
docker compose ps
```

## Testing Instructions

### Backend Tests
```powershell
cd backend
.\mvnw.cmd clean test
.\mvnw.cmd package
```
*Note: `TaskflowBackendApplicationTests` activates under `@ActiveProfiles("test")` when OS environment variables `TEST_DATASOURCE_URL`, `TEST_DATASOURCE_USERNAME`, `TEST_DATASOURCE_PASSWORD`, `TEST_FLYWAY_URL`, `TEST_FLYWAY_USER`, and `TEST_FLYWAY_PASSWORD` point to the dedicated isolated Neon integration-testing child branch (**verified 55/55 passing, 0 failed, 0 skipped** locally; otherwise skipped cleanly so automated tests do not modify development or production data).*

### Frontend Unit Tests & Quality Checks
```powershell
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

### Playwright Full-Stack E2E Tests
With the backend running on `:8080` and frontend running on `:3000`:
```powershell
cd frontend
npx playwright test
```

## REST API Documentation

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Safe service health status |
| `GET` | `/auth/csrf` | Public | Issue `XSRF-TOKEN` cookie |
| `POST` | `/auth/register` | Public | Register user & set `HttpOnly` JWT cookie |
| `POST` | `/auth/login` | Public | Authenticate user & set `HttpOnly` JWT cookie |
| `POST` | `/auth/logout` | Public | Clear `taskflow_token` cookie |
| `GET` | `/auth/me` | Authenticated | Return current authenticated user |
| `GET` | `/tasks` | Authenticated | List owned tasks (`status`, `priority`, `dueFrom`, `dueTo`, `search`, `page`, `size`, `sortBy`, `sortDir`) |
| `GET` | `/tasks/stats` | Authenticated | Return counts, completion rate, priority breakdown, 7-day upcoming deadlines, and overdue tasks |
| `GET` | `/tasks/{id}` | Authenticated | Get single owned task (`404` if missing or owned by another user) |
| `POST` | `/tasks` | Authenticated | Create task for authenticated user (`priority` defaults to `MEDIUM`) |
| `PUT` | `/tasks/{id}` | Authenticated | Update owned task fields, status, and priority |
| `DELETE` | `/tasks/{id}` | Authenticated | Delete owned task (`204 No Content`) |
| `PATCH` | `/users/me` | Authenticated | Update authenticated user's full name |
| `PUT` | `/users/me/password` | Authenticated | Change password (rate-limited), revoke prior JWTs (`token_version`), and clear cookie |

## Swagger Documentation

Interactive OpenAPI 3.1 documentation is available when the backend is running:
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`

## Security Implementation

- **Password Storage**: BCrypt hashing via Spring Security's `BCryptPasswordEncoder`.
- **Stateless JWT Cookies**: Signed with HMAC-SHA (`jjwt`), stored exclusively in `HttpOnly` cookies (never in `localStorage` or `sessionStorage`).
- **CSRF Protection**: `CookieCsrfTokenRepository.withHttpOnlyFalse()` with `X-XSRF-TOKEN` header validation on cookie-authenticated mutations and `NullAuthenticatedSessionStrategy` to prevent token rotation race conditions.
- **Rate Limiting**: IP-based rate limiter on `/auth/login`, `/auth/register`, and `/users/me/password` ignoring untrusted `X-Forwarded-For` headers unless configured behind a trusted proxy (`FORWARD_HEADERS_STRATEGY=framework`).
- **Token Revocation**: Changing a user's password increments `users.token_version` so pre-change JWT cookies fail validation cleanly (`401`).
- **Ownership & Error Hygiene**: User identity is derived solely from `@AuthenticationPrincipal UUID`; errors return RFC 9457 `ProblemDetail` JSON without stack traces.

## Design Decisions

- **Runtime Next.js API Proxy (`/api/[...path]`)**: Forwarding requests through a dynamic Next.js Route Handler lets the frontend and backend share the same origin on localhost, Docker, and Netlify (`SameSite=Lax` cookies work without third-party cookie blocking) while resolving `BACKEND_URL` at runtime.
- **JPA Specifications**: Used `JpaSpecificationExecutor<Task>` for dynamic filtering/search instead of nullable JPQL parameters, preventing PostgreSQL `lower(bytea)` type errors and keeping SQL clean.
- **Date-Only Semantics**: Due dates are persisted as PostgreSQL `DATE` (`LocalDate`) and formatted directly from `YYYY-MM-DD` strings in the UI to avoid timezone off-by-one shifts.

## Known Limitations

- In-memory rate limiting resets on pod restart and is per-replica (for multi-replica horizontal scaling beyond this single-node assessment cluster, a shared store like Redis would synchronize rate limits across replicas).
- The AKS cluster (`taskflow-aks`) runs on a single `Standard_D2as_v4` node (`Free` tier) to stay within Azure for Students budget constraints; therefore it provides pod-level rolling updates (`2` replicas + HPA `2–4`), not node-level high availability.
- Netlify frontend deployment currently uses `netlify-git` remote builds (`netlify deploy --prod --remote`); native GitHub push auto-deploy on Netlify requires connecting GitHub OAuth / the Netlify GitHub App in the Netlify project settings.

## Live Deployment & Demo Credentials

- **Live Frontend URL**: `https://taskflow-kirusigan.netlify.app`
- **Live Backend URL**: `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com` (Azure Kubernetes Service `taskflow-aks`, East Asia)
- **Live Swagger UI**: `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com/swagger-ui.html`
- **Evaluator Demo Account**:
  - **Email**: `demo@taskflow.app`
  - **Password**: `DemoPassword123!`

## AI Usage Statement

AI-assisted engineering tools were used during development to accelerate boilerplate scaffolding, test authoring, and documentation formatting. All architecture decisions, security reviews, bug diagnoses, live Neon PostgreSQL verifications, and test executions were directly inspected and verified against the running stack.

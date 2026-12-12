# Development Progress — TaskFlow

## Current Status
- **Phase**: Full-Stack Production Live on **Netlify + Azure AKS + Neon PostgreSQL** (**Verified End-to-End**)
- **Repository**: `https://github.com/kirusigan03/zenone-labs-fullstack-task-kirusigan.git` (`main` pushed)
- **Live Frontend**: `https://taskflow-kirusigan.netlify.app` (Netlify Free tier, Node 22, Next.js runtime proxy)
- **Live Backend**: `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com` (Azure AKS `taskflow-aks`, `2/2` Running pods, Let's Encrypt HTTPS)
- **Evaluator Demo Account**: `demo@taskflow.app` / `DemoPassword123!` (8 pre-seeded tasks)
- **Coding Deadline Compliance**: Completed December 9–10, 2026 (ahead of December 11, 11:59 PM SLT)
- **Production Deployment**: Initiated December 11–12, 2026 (`PROJECT_RULES.md` Rule 10 override); both AKS backend and Netlify frontend live and verified.

## Verification Results
- **Environment Separation (Neon PostgreSQL)**:
  - **Development Branch (`ep-solitary-dust-bixx3pla` / `-pooler`)**: Dedicated to local development and Docker Compose runtime checks via `SPRING_DATASOURCE_*` and `SPRING_FLYWAY_*` in gitignored `backend/.env`. Verified Flyway migrations (`PostgreSQL 18.7`, schema `public` at version `3`), HikariCP pooling, and Hibernate schema validation (`validate`).
  - **Isolated Integration-Testing Child Branch (`ep-super-truth-bislte7d` / `-pooler`)**: Dedicated exclusively to `@ActiveProfiles("test")` (`TaskflowBackendApplicationTests`) via `TEST_DATASOURCE_*` and `TEST_FLYWAY_*`, never mixing with development or production data.
  - **Production Branch**: Reserved for Netlify + Azure AKS (`taskflow-aks`) production deployment.
- **Backend Automated Tests & Packaging (`backend/`)**:
  - `.\mvnw.cmd clean test` (with `TEST_*` pointing to `ep-super-truth-bislte7d`): **55 tests run — 55 passed, 0 failed, 0 errors, 0 skipped** (`AuthControllerTest`, `AuthServiceTest`, `JwtServiceTest`, `SecurityFilterChainTest`, `TaskControllerTest`, `TaskServiceTest`, `UserControllerTest`, `UserServiceTest`, and `TaskflowBackendApplicationTests` with Flyway schema `v3`).
  - `.\mvnw.cmd package -DskipTests`: `backend/target/taskflow-backend-0.0.1-SNAPSHOT.jar` built (`BUILD SUCCESS`).
- **Docker Compose Runtime Verification (`zenone-backend` + `zenone-frontend` against dev Neon)**:
  - `docker compose config -q`, `docker compose build`, `docker compose up -d --force-recreate`, and `docker compose ps`: both `zenone-backend-1` (`:8080`) and `zenone-frontend-1` (`:3000`) started cleanly and reported `healthy` (Flyway `v3` validated against dev Neon).
  - Containerized & Local Live Playwright E2E (`npx playwright test`): **1 passed (1.2m)** covering registration, task priority CRUD & sorting, **all 6 Kanban pointer drag-and-drop transitions**, empty-column drop, same-column & outside-column no-op checks, keyboard drag-and-drop (`Space` → `ArrowRight` → `Space`), reload persistence, Calendar navigation & prefilled creation, Dashboard analytics & All Tasks sync, Profile Settings name updates, password change session invalidation (`401`), cross-user isolation (`404`), responsiveness across `360px`–`1440px`, zero hydration warnings/errors, and 12 desktop/mobile screenshots (`docs/screenshots/`).
- **Hydration & Kanban Drag-and-Drop Audit**:
  - Verified SSR vs hydrated DOM across `/login`, `/register`, `/dashboard`, `/tasks`, `/board`, `/calendar`, and `/settings` in clean extension-free Chromium (`0` hydration warnings; SSR HTML omits `data-qb-installed` and `suppresshydrationwarning`, confirming those `<html>` attributes originate from the QuillBot browser extension).
  - Upgraded `/board` drag-and-drop (`#69`–`#70`): deterministic `DndContext` `id`, `MouseSensor` + `TouchSensor` + column-snapping `KeyboardSensor`, `pointerWithin` collision detection, full card body + grip handle dragging, non-overlapping `DragOverlay`, active `grabbing` cursor, destination drop-zone highlighting, and same-column no-op protection.
- **Azure Container Registry (`taskflowkirusiganacr` in `taskflow-rg`, East Asia)**:
  - Verified existing `Azure for Students` subscription, `taskflow-rg`, and `taskflowkirusiganacr` (`adminUserEnabled: false`).
  - Built multi-stage non-root image from `backend/Dockerfile` (`0` `.env`/secret files embedded) and pushed `taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io/taskflow-backend:1.0.0` and `:11d0bb3` (index digest `sha256:1d59cc797527f5983c9dc261da0dfaf60b40fc38917edb80efa8e5043ad6497e`, `linux/amd64` manifest `sha256:6fb05cef8a45100a8dbdb7e5e4e7d9973f6480c1f67ad4d7aff8788cd555be24`, compressed size `138,466,227` bytes).
- **Azure Kubernetes Service (`taskflow-aks` in `taskflow-rg`, East Asia)**:
  - Provisioned `taskflow-aks` (`Free` tier, Kubernetes `1.36.6`, `1 × Standard_D2as_v4` Linux node with `32 GiB` Ephemeral OS disk, Managed Identity `AcrPull`, Azure `Standard` Load Balancer).
  - Installed Traefik v3.8.1 (`20.239.118.155`, FQDN `taskflow-kirusigan-api.eastasia.cloudapp.azure.com`) and `cert-manager` v1.17.1 (`letsencrypt-prod`, `Ready: True`).
  - Verified production Neon branch (`ep-wispy-heart-bihzet6t` / `-pooler`, `PostgreSQL 18.7`, `backend/.env.prod` gitignored): aligned empty schema-only `flyway_schema_history` (`V1`–`V3`) non-destructively and verified `Successfully validated 3 migrations` (`ddl-auto: validate`).
  - Verified `2/2` running backend pods (`uid=100` non-root, HPA `cpu: 18%/75%`, node usage `16%` CPU / `32%` memory), zero-downtime `kubectl rollout restart`, and live HTTPS smoke checks (`/health` `200`, `/swagger-ui/index.html` `200`, `401` unauthenticated, `HttpOnly; Secure; SameSite=Lax` cookies, `403` missing CSRF, Task CRUD + Priority + Calendar + Dashboard stats + Kanban update, `404` cross-user isolation, `PATCH /users/me`, `PUT /users/me/password` token invalidation `401`, and disposable test cleanup back to `users=0`, `tasks=0`).
  - Configured Azure Entra ID federated OIDC app (`taskflow-github-aks-cd`) with least-privilege `AcrPush` + `AKS Cluster User Role` and `.github/workflows/backend-deploy-aks.yml`.
- **Frontend Checks (`frontend/`)**:
  - `npm run typecheck`: `0` errors.
  - `npm run lint`: `0` errors, `0` warnings.
  - `npm test`: `6` files, **`26/26` passed**.
  - `npm run build`: `next build` (all 11 static/dynamic routes `/login`, `/register`, `/dashboard`, `/tasks`, `/board`, `/calendar`, `/settings`, and `/api/[...path]` proxy) succeeded.

- **GitHub Actions CI/CD & Production Netlify Verification**:
  - `Backend CI` (`48969052555`) & `Frontend CI` (`48969052532` / `48973464208`): `success` (`55/55` backend tests including `TaskflowBackendApplicationTests` on isolated Neon `ep-super-truth-bislte7d`, `0` skipped).
  - `Backend Deploy AKS` (`48973464271` on `#85` `7de4e91`): `test` (`55/55`) + `deploy-aks` (`success`) using Azure OIDC (`taskflow-github-aks-cd`), ACR `Reader` + `AcrPush`, `azure/use-kubelogin@v1`, Entra ID `aks-set-context` (`Role/taskflow-deployer`), rolling deployment to `:7de4e91`, and HTTPS `/health` (`200`).
  - **Netlify Production (`https://taskflow-kirusigan.netlify.app`, deploy `6b1d3d039a31ddfc51700cc4`)**: Free plan (`nf_team_dev`), `base: frontend`, `npm run build`, `.next`, Node 22, `@netlify/plugin-nextjs`, `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`, `sso_login: false`, `APP_CORS_ALLOWED_ORIGINS` updated on AKS (`#86`).
  - **Live Production HTTP Security & E2E**: Verified `GET /api/auth/csrf` (`200`), `POST /api/tasks` missing CSRF (`403`), cross-user `GET /api/tasks/{id}` (`404`), `PUT /api/users/me/password` invalidating prior JWT (`401`), `POST /api/auth/logout` clearing `taskflow_token` (`Max-Age=0; Secure; HttpOnly; SameSite=Lax`); Playwright E2E (`npx playwright test` with `PLAYWRIGHT_BASE_URL=https://taskflow-kirusigan.netlify.app`) **1 passed (1.6m)** with `0` hydration warnings and `0` unexpected errors; disposable test accounts cleaned from Neon production and replaced with `demo@taskflow.app` (verified in live browser across all routes & `360px`–`1440px`).

## Recent Commits
- `fd5e244` `#61, refine sidebar profile layout and sign out button`
- `fe69585` `#62, implement task priority with database migration and filtering`
- `ef1f21e` `#63, implement responsive Kanban board with task status movement`
- `c4ec9e3` `#64, implement task calendar with due date navigation and filtering`
- `3408d0a` `#65, enhance dashboard with task analytics and deadline insights`
- `b206626` `#66, implement secure profile settings and password management`
- `ec04227` `#67, complete cross-feature regression and responsive verification`
- `9495037` `#68, update project documentation and screenshots`
- `7ca158d` `#69, fix Kanban drag and drop with persistent status synchronization`
- `84afa60` `#70, prevent duplicate status updates and refine overlay accessibility`
- `a064167` `#71, add Kanban drag and drop regression tests`
- `0d53e73` `#72, update verification documentation with hydration and Kanban findings`
- `11d0bb3` `#73, record approved deployment schedule and Azure target`
- `4bbaf9d` `#74, update deployment documentation with ACR backend image details`
- `90e3001` `#75, ignore production env and Kubernetes secret files`
- `470f527` `#76, add Kubernetes manifests for AKS deployment`
- `1d704f3` `#77, add GitHub Actions OIDC workflow for AKS deployment`
- `7c69fa9` `#78, update documentation for AKS production deployment`
- `851e47e` `#79, scope AKS GitHub CD to taskflow namespace`
- `ca0646f` `#80, add Netlify runtime configuration for Next.js frontend`
- `d9d592d` `#81, update documentation with verified Neon testing branch results`
- `2ca32dc` `#82, forward SIGTERM in backend Dockerfile for graceful shutdown`
- `c63811a` `#83, unset empty TEST_JWT_SECRET in AKS deploy workflow`
- `b9a4eb4` `#84, fix AKS deploy workflow kubelogin action name`
- `7de4e91` `#85, pass GITHUB_TOKEN to kubelogin action in AKS workflow`
- `2e8cd51` `#86, configure Netlify production origin in AKS CORS`
- `8ad488a` `#87, handle HTTP/2 401 console format in Playwright E2E`

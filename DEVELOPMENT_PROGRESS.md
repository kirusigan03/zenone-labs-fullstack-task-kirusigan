# Development Progress — TaskFlow

## Current Status
- **Phase**: Backend Production Live on Azure Kubernetes Service (AKS) (**HTTPS Verified at `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`; Netlify Frontend Awaiting Approval**)
- **Repository**: `https://github.com/kirusigan03/zenone-labs-fullstack-task-kirusigan.git` (`main` pushed)
- **Latest Commits**: `#74` (`4bbaf9d`), `#75` (`90e3001`), `#76` (`470f527`), `#77` (`1d704f3`) + `#78` documentation update
- **Coding Deadline Compliance**: Completed December 9–10, 2026 (ahead of December 11, 11:59 PM SLT)
- **Production Deployment**: Initiated December 11–12, 2026 (`PROJECT_RULES.md` Rule 10 override); AKS backend deployed and verified (`Netlify` frontend pending approval)

## Verification Results
- **Environment Separation (Neon PostgreSQL)**:
  - **Development Branch (`ep-solitary-dust-bixx3pla` / `-pooler`)**: Dedicated to local development and Docker Compose runtime checks via `SPRING_DATASOURCE_*` and `SPRING_FLYWAY_*` in gitignored `backend/.env`. Verified Flyway migrations (`PostgreSQL 18.7`, schema `public` at version `3`), HikariCP pooling, and Hibernate schema validation (`validate`).
  - **Isolated Integration-Testing Child Branch (`ep-fragrant-lake-biitwqnf` / `-pooler`)**: Dedicated exclusively to `@ActiveProfiles("test")` (`TaskflowBackendApplicationTests`) via `TEST_DATASOURCE_*` and `TEST_FLYWAY_*`, never mixing with development or production data.
  - **Production Branch**: Reserved for Vercel + Render production deployment upon explicit user approval.
- **Backend Automated Tests & Packaging (`backend/`)**:
  - `.\mvnw.cmd clean test` (with `TEST_*` pointing to `ep-fragrant-lake-biitwqnf`): **55 tests run — 55 passed, 0 failed, 0 errors, 0 skipped** (`AuthControllerTest`, `AuthServiceTest`, `JwtServiceTest`, `SecurityFilterChainTest`, `TaskControllerTest`, `TaskServiceTest`, `UserControllerTest`, `UserServiceTest`, and `TaskflowBackendApplicationTests` with Flyway schema `v3`).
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

## Remaining Action Items (Manual / Scheduled)
1. **GitHub Actions Repository Secrets**: Configure the six `TEST_*` secrets for remote isolated `Backend CI` testing, plus the three OIDC IDs (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`) and variable `AZURE_AKS_CD_ENABLED=true` for automated AKS deploys.
2. **Netlify Frontend Deployment (Awaiting Approval)**: Deploy `frontend/` to Netlify wired to `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`, add the live Netlify domain to `APP_CORS_ALLOWED_ORIGINS`, run final production browser verification, and update `README.md` with live frontend URL & demo credentials.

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

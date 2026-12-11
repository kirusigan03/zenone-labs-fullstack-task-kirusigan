# TaskFlow — Phase 4 Production Deployment Guide

*Production deployment approved and initiated December 11, 2026 (`PROJECT_RULES.md` Rule 10).*

## 1. Neon PostgreSQL Setup
Keep **Development**, **Isolated Integration-Testing**, and **Production** strictly separated across separate Neon branches:
1. **Development Branch** (local `backend/.env` and Docker Compose via `SPRING_DATASOURCE_*` / `SPRING_FLYWAY_*`):
   - Connects to the development Neon branch only (`V1`–`V3` applied).
2. **Isolated Integration-Testing Branch** (`@ActiveProfiles("test")` / `TaskflowBackendApplicationTests` via `TEST_DATASOURCE_*` / `TEST_FLYWAY_*`):
   - Uses a dedicated Neon child branch (`ep-fragrant-lake-biitwqnf` pooled/direct endpoints) so automated tests never touch development or production data.
   - To enable full DB integration tests in remote GitHub Actions `Backend CI` pushes to `main`, open GitHub repository **Settings -> Secrets and variables -> Actions -> New repository secret** and configure:
     - `TEST_DATASOURCE_URL` (`jdbc:postgresql://<test-pooled-host>/neondb?sslmode=require`)
     - `TEST_DATASOURCE_USERNAME`
     - `TEST_DATASOURCE_PASSWORD`
     - `TEST_FLYWAY_URL` (`jdbc:postgresql://<test-direct-host>/neondb?sslmode=require`)
     - `TEST_FLYWAY_USER`
     - `TEST_FLYWAY_PASSWORD`
3. **Production Branch (`neondb` on Neon)**:
   - Copy the **pooled** connection string (`-pooler...aws.neon.tech/neondb?sslmode=require`) for `SPRING_DATASOURCE_URL`.
   - Copy the **direct** connection string (`...aws.neon.tech/neondb?sslmode=require`) for `SPRING_FLYWAY_URL`.
   - Flyway automatically executes `V1__init_schema.sql`, `V2__add_task_priority.sql`, and `V3__add_user_token_version.sql` on first backend startup.

## 2. Azure Container Registry (Verified Backend Image)
- **Subscription**: `Azure for Students`
- **Resource Group**: `taskflow-rg`
- **Registry Name**: `taskflowkirusiganacr` (`East Asia`, `Basic` SKU, `adminUserEnabled: false`)
- **Login Server**: `taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io`
- **Repository**: `taskflow-backend`
- **Verified Tags**: `1.0.0`, `11d0bb3`
- **Manifest Index Digest**: `sha256:1d59cc797527f5983c9dc261da0dfaf60b40fc38917edb80efa8e5043ad6497e`
- **Linux/AMD64 Image Manifest Digest**: `sha256:6fb05cef8a45100a8dbdb7e5e4e7d9973f6480c1f67ad4d7aff8788cd555be24`
- **Compressed Image Size**: `138,466,227` bytes (~`132.05 MiB`; non-root `spring` user, `/app/app.jar` only)

## 3. Backend Deployment on Azure (Azure Container Apps — Recommended)
- Pull `taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io/taskflow-backend:11d0bb3` (or `:1.0.0`) using Managed Identity (`AcrPull` role, keeping ACR admin user disabled).
- **Target Port / Health Check**: Port `8080`, HTTP probe `/health`
- **Required Environment Variables / Secrets**:
  - `SPRING_PROFILES_ACTIVE=prod` (enables `APP_COOKIE_SECURE=true` and `FORWARD_HEADERS_STRATEGY=framework`)
  - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
  - `SPRING_FLYWAY_URL`, `SPRING_FLYWAY_USER`, `SPRING_FLYWAY_PASSWORD`
  - `JWT_SECRET` (minimum 256-bit cryptographically random key)
  - `APP_CORS_ALLOWED_ORIGINS=https://<your-netlify-site>.netlify.app`
  - `APP_COOKIE_SECURE=true`
  - `APP_COOKIE_SAME_SITE=Lax`

## 4. Frontend Deployment on Netlify
- **Base Directory**: `frontend`
- **Build Command**: `npm run build`
- **Plugin / Runtime**: `@netlify/plugin-nextjs`
- **Environment Variable**:
  - `BACKEND_URL=https://<your-azure-backend-fqdn>`
- Because `/api/[...path]/route.ts` proxies `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS` browser requests server-side from Netlify to Azure at runtime, authentication cookies (`taskflow_token`, `XSRF-TOKEN`) remain first-party to the Netlify domain and work reliably with `SameSite=Lax` and `Secure=true`.

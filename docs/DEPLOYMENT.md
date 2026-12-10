# TaskFlow — Phase 4 Production Deployment Guide

*Production deployment begins upon explicit approval following final local inspection.*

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
3. **Production Branch (`neondb` on Phase 4 deployment)**:
   - Copy the **pooled** connection string (`-pooler...aws.neon.tech/neondb?sslmode=require`) for `SPRING_DATASOURCE_URL`.
   - Copy the **direct** connection string (`...aws.neon.tech/neondb?sslmode=require`) for `SPRING_FLYWAY_URL`.
   - Flyway automatically executes `V1__init_schema.sql`, `V2__add_task_priority.sql`, and `V3__add_user_token_version.sql` on first backend startup.

## 2. Backend Deployment on Render (`render.yaml`)
- **Service Type**: Web Service (Docker via `backend/Dockerfile`, or Java 21 native build `./mvnw -B package -DskipTests` and start `java -Dserver.port=$PORT -jar target/taskflow-backend-0.0.1-SNAPSHOT.jar`).
- **Health Check Path**: `/health`
- **Required Environment Variables**:
  - `SPRING_PROFILES_ACTIVE=prod` (enables `APP_COOKIE_SECURE=true` and `FORWARD_HEADERS_STRATEGY=framework`)
  - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
  - `SPRING_FLYWAY_URL`, `SPRING_FLYWAY_USER`, `SPRING_FLYWAY_PASSWORD`
  - `JWT_SECRET` (minimum 256-bit cryptographically random key)
  - `APP_CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>.vercel.app`
  - `APP_COOKIE_SECURE=true`
  - `APP_COOKIE_SAME_SITE=Lax`

## 3. Frontend Deployment on Vercel
- **Framework Preset**: Next.js
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Environment Variable**:
  - `BACKEND_URL=https://<your-render-backend>.onrender.com`
- Because `/api/[...path]/route.ts` proxies `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS` browser requests server-side from Vercel to Render at runtime, authentication cookies (`taskflow_token`, `XSRF-TOKEN`) remain first-party to the Vercel domain and work reliably with `SameSite=Lax` and `Secure=true`.

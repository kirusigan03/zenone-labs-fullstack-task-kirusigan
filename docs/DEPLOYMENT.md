# TaskFlow — Phase 4 Production Deployment Guide

*Production deployment begins December 12, 2026.*

## 1. Neon PostgreSQL Setup
1. **Production Branch (`neondb`)**:
   - Copy the **pooled** connection string (`-pooler...aws.neon.tech/neondb?sslmode=require`) for `SPRING_DATASOURCE_URL`.
   - Copy the **direct** connection string (`...aws.neon.tech/neondb?sslmode=require`) for `SPRING_FLYWAY_URL`.
2. **Isolated Testing Branch (for GitHub Actions CI)**:
   - Create a separate Neon branch (e.g. `ci-test`) and store its URL and credentials as GitHub repository secrets (`TEST_DATASOURCE_URL`, `TEST_DATASOURCE_USERNAME`, `TEST_DATASOURCE_PASSWORD`, `TEST_FLYWAY_URL`, `TEST_FLYWAY_USER`, `TEST_FLYWAY_PASSWORD`, `TEST_JWT_SECRET`).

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
- Because `/api/[...path]/route.ts` proxies browser requests server-side from Vercel to Render at runtime, authentication cookies (`taskflow_token`, `XSRF-TOKEN`) remain first-party to the Vercel domain and work reliably with `SameSite=Lax` and `Secure=true`.

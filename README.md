# TaskFlow — ZenOne Labs Full Stack Developer Internship Assessment

A Task Management Web Application built with **Next.js (App Router, TypeScript)**, **Spring Boot (Java 21 LTS)**, and **Neon PostgreSQL**.

## Technology Stack
- **Frontend**: Next.js 16.5 (App Router, TypeScript strict mode), Tailwind CSS v4, Radix Dialog + shadcn-style UI components, Lucide React, React Hook Form, Zod, TanStack Query, Sonner, Vitest + React Testing Library, Playwright
- **Backend**: Java 21 LTS, Spring Boot 4.2.0, Spring Web, Spring Security, Spring Data JPA, Hibernate, Jakarta Bean Validation, JWT (`jjwt` 0.12.6), BCrypt, Flyway, Springdoc OpenAPI / Swagger UI (`2.8.5`), Spring Boot Actuator
- **Database**: Neon PostgreSQL (`sslmode=require`, pooled runtime + direct Flyway migrations)

## Repository Structure
- `frontend/` — Next.js App Router frontend
- `backend/` — Spring Boot modular monolith backend (`auth`, `user`, `task`, `security`, `config`, `common`)
- `docs/screenshots/` — Desktop and mobile verification screenshots
- `PROJECT_RULES.md` — Project rules and governance
- `REQUIREMENTS_CHECKLIST.md` — Assessment requirements & verification checklist
- `DEVELOPMENT_PROGRESS.md` — Implementation progress, test results, and commit history

## Setup & Run Instructions

### 1. Backend (`backend/`)
1. Copy `backend/.env.example` to `backend/.env` (excluded from Git via `.gitignore`) and fill in your Neon PostgreSQL credentials and a secure 256-bit+ `JWT_SECRET`:
   - `SPRING_DATASOURCE_URL` — Neon pooled endpoint (`?sslmode=require`)
   - `SPRING_FLYWAY_URL` — Neon direct endpoint (`?sslmode=require`)
   - `JWT_SECRET` — Cryptographically random secret
2. Start the Spring Boot backend:
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
3. Run unit & MockMvc tests / build JAR:
   ```powershell
   .\mvnw.cmd clean test
   .\mvnw.cmd package
   ```

### 2. Frontend (`frontend/`)
1. Copy `frontend/.env.example` to `frontend/.env.local` (`BACKEND_URL=http://localhost:8080`).
2. Install dependencies and start the development server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Run frontend tests, typecheck, lint, and production build:
   ```powershell
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```
4. Run Playwright E2E tests (with backend on `:8080` and frontend on `:3000`):
   ```powershell
   npx playwright test
   ```

## API Documentation
When running locally on port `8080`:
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI Spec**: `http://localhost:8080/v3/api-docs`
- **Health Check**: `GET /health`

### Core Endpoints
- `GET /auth/csrf` — Issue `XSRF-TOKEN` cookie for browser mutations
- `POST /auth/register` — Register a new user and set `HttpOnly` JWT cookie
- `POST /auth/login` — Authenticate user and set `HttpOnly` JWT cookie
- `POST /auth/logout` — Clear authentication cookie
- `GET /auth/me` — Get current authenticated user
- `GET /tasks` — List authenticated user's tasks (`status`, `search`, `page`, `size`, `sortBy`, `sortDir`)
- `GET /tasks/stats` — Get user-specific task counts (`total`, `todo`, `inProgress`, `completed`, `overdue`)
- `GET /tasks/{id}` — Retrieve a single owned task
- `POST /tasks` — Create a task
- `PUT /tasks/{id}` — Update task fields and status
- `DELETE /tasks/{id}` — Delete an owned task

## Live URLs & Demo Credentials
*To be populated upon Phase 4 production deployment (December 12, 2026).*

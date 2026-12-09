# Requirements Checklist — TaskFlow

## Phase 1: Project Foundation, Backend & Database
- [x] Initialize Git repository (`main`)
- [x] Create `PROJECT_RULES.md`, `REQUIREMENTS_CHECKLIST.md`, `DEVELOPMENT_PROGRESS.md`
- [ ] Initialize Next.js frontend foundation (`frontend/`)
- [ ] Initialize Spring Boot backend (`backend/`)
- [ ] Configure Neon PostgreSQL connection (pooled & direct, SSL, HikariCP)
- [ ] Implement Flyway database migrations (`users`, `tasks` tables, indexes, constraints)
- [ ] Implement `User` entity and repository
- [ ] Implement user registration (`POST /auth/register`) with validation & duplicate email handling
- [ ] Implement login & JWT authentication (`POST /auth/login`) with HttpOnly cookies
- [ ] Implement session management & logout (`GET /auth/me`, `POST /auth/logout`)
- [ ] Implement `Task` entity and repository
- [ ] Implement task creation (`POST /tasks`) with ownership validation
- [ ] Implement task retrieval (`GET /tasks`, `GET /tasks/:id`)
- [ ] Implement task update (`PUT /tasks/:id`) with ownership enforcement
- [ ] Implement task deletion (`DELETE /tasks/:id`) with ownership enforcement
- [ ] Implement task filtering (`status`) and search (`title`/`description`)
- [ ] Implement task pagination, sorting, overdue handling, and statistics (`GET /tasks/stats`)
- [ ] Implement centralized API error handling (`@RestControllerAdvice` + ProblemDetail)
- [ ] Configure Swagger / OpenAPI documentation and safe `GET /health` endpoint
- [ ] Add backend tests (JUnit 5, Mockito, MockMvc, Neon testing branch integration tests)
- [ ] Verify all APIs against running backend & update `DEVELOPMENT_PROGRESS.md`

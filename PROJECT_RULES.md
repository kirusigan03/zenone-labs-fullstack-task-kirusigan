# Project Rules — TaskFlow

1. **Backend**: Spring Boot (Java 21 LTS, Maven) modular monolith only.
2. **Frontend**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide React, React Hook Form, Zod, TanStack Query.
3. **Database**: Neon PostgreSQL from day one. No local application database (no local PostgreSQL, Docker PostgreSQL, SQLite, H2, or in-memory substitutes).
4. **Authentication & Security**: Secure JWT authentication with BCrypt password hashing, HttpOnly cookies, CSRF protection for cookie-authenticated mutations, restricted CORS, and no sensitive tokens in `localStorage`.
5. **Task Ownership**: Strict user-specific task ownership derived from the verified authentication context. Never trust client-supplied `userId`.
6. **UI/UX**: Professional UI/UX.
7. **Code Quality**: Industry-standard clean code (SOLID, DRY, KISS, thin controllers, service-layer business logic, DTOs, `@RestControllerAdvice` error handling).
8. **Prioritization**: Mandatory features before optional features.
9. **Git Workflow**: Individual Git commits after every completed feature using `#<task-number>, <short description>`. No fake, empty, or backdated commits. Never commit secrets.
10. **Schedule**:
    - Coding deadline: December 11, 2026, 11:59 PM (Sri Lanka time).
    - Deployment starts: December 12, 2026.
11. **Integrity**: No fabricated progress or test results.
12. **Conflict Protection**: Before implementing any instruction that contradicts these rules or the assessment PDF, raise a `PROJECT DECISION CONFLICT` reminder and wait for explicit confirmation.

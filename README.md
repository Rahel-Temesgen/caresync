# CareSync

CareSync is an integrated school management project with one unified Next.js frontend and a shared NestJS API/MySQL database.

## Project layout

- `frontend/unified` — The active frontend. It serves the welcome page, role-specific sign-in, and protected student, parent, teacher, and admin portals on port 3000.
- `frontend/student`, `frontend/parent`, `frontend/teacher`, `frontend/admin` — Preserved original portals for reference during migration; they are not the active frontend.
- `backend` — NestJS API, role guards, Prisma schema/migrations, and fictional seed records.
- `docs/API_CONTRACT.md` — API URLs, auth, request rules, roles, and routes.
- `docs/DATABASE_SCHEMA.md` — shared records and relationships.
- `docs/SETUP.md` — local setup, demo sign-ins, and database commands.

## Local development

Follow [docs/SETUP.md](docs/SETUP.md). The local backend uses MySQL without Docker. Its idempotent fictional seed provisions one administrator, seven teachers, ten two-parent families, and twenty students. Never use the documented demo credentials with real student data.

The unified frontend offers `/login/student`, `/login/parent`, `/login/teacher`, and `/login/admin`. The backend verifies the actual account role for every session. Accounts are provisioned by the school; public registration is disabled. Student requests resolve the student's own profile from the session. Parent access is checked against the parent-child relationship. Teachers are scoped to assigned classes. Student-to-teacher direct messages are not supported.

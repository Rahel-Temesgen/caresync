# caresync setup

## Requirements

- Node.js 22 or another version supported by the pinned Next.js release
- npm

## Run the student dashboard

In a terminal, from the repository root:

1. Change to frontend/student.
2. Run npm ci.
3. Run npm run dev.
4. Open the local address printed by Next.js.

To create a production build, run npm run build from frontend/student.

## Configuration

The frontend currently needs no environment variables to show its shell. The shared API base URL and authentication method have not been agreed yet; add environment variable names only after the backend team confirms them. Keep secrets in server-only environment variables and never expose AI or service keys to browser code.

## Module layout

The parent, teacher, admin, and backend directories are placeholders for separately developed modules. The student frontend should connect to the shared backend after the team reviews docs/API_CONTRACT.md and confirms the existing API and database conventions.

# caresync

The repository is organized as a shared project for four separately developed modules. The student dashboard is the first active frontend.

## Structure

- frontend/student — Next.js student dashboard
- frontend/parent — reserved for the parent module
- frontend/teacher — reserved for the teacher module
- frontend/admin — reserved for the school administrator module
- backend — shared backend structure, awaiting the team's API and database decisions
- docs/API_CONTRACT.md — draft API contract for review with the backend team
- docs/DATABASE_SCHEMA.md — shared data ownership and schema planning
- docs/SETUP.md — setup steps

## Student module

Open frontend/student and follow docs/SETUP.md. Student data remains in clear empty states until the module is connected to the shared school API. The student module must use shared identifiers and must not create duplicate student, parent, teacher, class, subject, or academic-year records.

The API contract is still a draft. Confirm authentication, endpoint names, shared IDs, and data permissions with the team before implementing backend routes or database models.

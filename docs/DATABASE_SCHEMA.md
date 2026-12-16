# CareSync database schema

`backend/database/schema.prisma` is the canonical schema. It uses Prisma ORM 6 with a local MySQL database (`mysql` provider). Identifiers are UUID strings stored as `CHAR(36)`, and timestamps use MySQL `DATETIME(3)`.

## Shared school data

- `schools` owns the school-wide roster and academic structure.
- `users` stores a login, role, display name, and active state. `sessions` stores only hashes of session tokens.
- `students`, `parents`, and `teachers` are role-specific profiles linked to users. A student can exist without a user login or class placement; administrators provision all role accounts.
- `parent_students` links parents and students. `enrollments` connects students to classes and academic years.
- `class_sections`, `subjects`, `academic_years`, `terms`, and `teaching_assignments` define classes, subjects, terms, and teacher assignments.
- Attendance, assignments, assessments, grades, learning materials, timetables, communication, reports, announcements, notifications, fees, and audit logs reference these shared records.
- Parent feedback, teacher attendance, and student extracurricular activity records use additive tables in the December 15, 2026 migration.

## Roster lifecycle

The admin API can create, edit, and deactivate students, parents, teachers, administrators, classes, and subjects. Deactivation preserves grades, attendance, payment history, and audit references. Inactive accounts cannot sign in. Student removal deactivates its linked login; parent, teacher, and administrator removal deactivates their user account. The demo seed creates fictional records, all stored in MySQL and editable through the admin portal.

## Migrations and sample data

Prisma migration SQL is stored in `backend/database/migrations`. `backend/database/seed.ts` is idempotent for the CareSync demo records and is intended only for local development. Review pending migrations before applying them to a database with existing records. See [SETUP.md](SETUP.md) for MySQL installation, credentials, and startup steps.

# CareSync local setup

CareSync uses one NestJS API, one unified Next.js frontend, and a local MySQL database. Docker is not required. The original role portal folders are preserved as migration backups.

## 1. Install and start MySQL

Install MySQL Server for Windows using the [official MySQL downloads](https://dev.mysql.com/downloads/installer/). In the installer, configure MySQL Server as a Windows service and start it. If it is stopped later, open **Services** from the Windows Start menu, find the MySQL service (often named `MySQL80`), and choose **Start**. MySQL listens on port `3306` by default.

Open MySQL Workbench or a MySQL command prompt and create a database and local development account:

```sql
CREATE DATABASE caresync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'caresync'@'localhost' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON caresync.* TO 'caresync'@'localhost';
```

Use a private password on your computer and keep it in the local `.env` file only.

## 2. Configure and seed the backend

```powershell
cd C:\Users\hp\Documents\projects\caresync\backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL` to `mysql://caresync:YOUR_PASSWORD@localhost:3306/caresync`. Percent-encode special characters in the password. All account creation is restricted to authorized school administrators.

AI features are optional. To enable them, add your provider API key and a supported model name as `OPENAI_API_KEY` and `OPENAI_MODEL` in `backend/.env`. Without both values, the student assistant and teacher feedback generator return an explicit unavailable message. The student assistant sends only the question and assigned lesson text; the teacher generator sends aggregated school records without student names or IDs.

Install dependencies and generate the Prisma client. `db:setup` runs Prisma migrations and seeds the fictional data. It may apply any pending migration, including the additive family-feedback and school-activity migration. Review those SQL files and confirm the target database before running it; this project session did not execute migrations.

Run from the backend directory:

```powershell
npm install
npm run db:generate
npm run db:setup
```

`db:setup` runs the migration generator, applies pending migrations, inserts fictional demo data, and checks its relationships. It is intended for a new local database. Do not run it against a database with existing records until you have reviewed the migration plan and backed up the database. This workflow does not call `db:reset`.

## 3. Install the unified frontend

In a second terminal, run:

```powershell
cd C:\Users\hp\Documents\projects\caresync\frontend\unified
Copy-Item .env.example .env.local
npm install
```

After both dependency installs and database setup, start the API and unified frontend together from the project root:

```powershell
cd C:\Users\hp\Documents\projects\caresync
npm run start:dev
```

The unified frontend runs on port `3000` and the backend on port `4000`. MySQL must already be running.

Open `http://localhost:3000`. The welcome page links to the role-specific sign-in pages:

- Student: `http://localhost:3000/login/student`
- Parent: `http://localhost:3000/login/parent`
- Teacher: `http://localhost:3000/login/teacher`
- Admin: `http://localhost:3000/login/admin`

The backend checks the actual role attached to each account. Public registration is disabled for every role. School administrators provision accounts. The unified app contains role-specific student, parent, teacher, and admin pages backed by the shared API.

## Demo accounts

The seed creates one administrator, seven teachers, ten families, twenty parents, and twenty students, with both parents linked to each pair of siblings. All four demo roles use `CareSyncDemo26!` locally:

- Admin: `admin@caresync.demo`
- Student: `student.01@caresync.demo`
- Parent: `parent.01@caresync.demo`
- Teacher: `teacher.01@caresync.demo`

Change or remove demo credentials before using any real student information. All accounts are for local development only; normal accounts are provisioned by the school.

## Useful backend commands

- `npm run db:generate` — regenerate Prisma Client.
- `npm run db:migration:generate` — generate the initial schema migration when none exists.
- `npm run db:migrate` — apply a development migration.
- `npm run db:deploy` — apply committed migrations.
- `npm run db:seed` — insert/update the fictional sample dataset.
- `npm run db:verify` — check sample data and relationships.
- `npm run build` — compile the NestJS API.

For a deployment across different hostnames, configure HTTPS, trusted portal origins, and a shared cookie domain in the backend environment.

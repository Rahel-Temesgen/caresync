# CareSync shared API contract

Status: implemented local development contract, version 1. The unified frontend uses one backend and shared canonical records.

## Base URL, IDs, and request format

- Local base URL: `http://localhost:4000/api/v1`; production must use HTTPS.
- Send JSON requests with `Content-Type: application/json`.
- Browser requests include credentials: `fetch(url, { credentials: 'include' })`.
- Public IDs are UUID strings stored in MySQL. Timestamps are ISO 8601. Date-only values use `YYYY-MM-DD`; timetable times use `HH:mm` in the school's timezone.
- Set each app's `NEXT_PUBLIC_API_BASE_URL` to the local base URL.

## Authentication

`POST /auth/login` body: `{ "email": "...", "password": "..." }`. Success returns `{ user, csrfToken, expiresAt }` and sets an HttpOnly `caresync.sid` session cookie plus a readable `caresync.csrf` cookie. Send the CSRF value in `X-CSRF-Token` for authenticated `POST`, `PATCH`, and `DELETE` calls. Never store session credentials in local storage.

Public registration is disabled for every role. Schools provision accounts through protected administrator workflows. The unified frontend provides `/login/student`, `/login/parent`, `/login/teacher`, and `/login/admin`; the selected role is a navigation choice only. The backend checks the actual account role and rejects mismatches.

`GET /auth/me` returns the current role and linked profile ID. `POST /auth/logout` revokes the server-side session and clears both cookies. `CORS_ORIGINS` controls the allowed local frontend origins.

For production portals on sibling subdomains, configure `COOKIE_DOMAIN` to the shared parent domain (for example `.school.example`) so the frontend can read the CSRF cookie. Keep the session cookie HttpOnly. Put the API and portals on the same site; otherwise use a same-origin frontend proxy/BFF.

Roles are `STUDENT`, `PARENT`, `TEACHER`, and `ADMIN`. Every role-scoped route resolves identity from the session. Student routes never accept a student ID. Parent child routes check the active `parent_students` relationship on every request. Teacher operations verify assigned classes, subjects, and current enrollment. Admin routes require the admin role.

## Endpoints

| Role | Method and path | Purpose |
| --- | --- | --- |
| Public | `POST /auth/login` | Start a session |
| Public | `POST /auth/register` | Disabled; returns `403` because CareSync accounts are managed by school administrators |
| Signed-in | `GET /auth/me` | Read current identity |
| Signed-in | `POST /auth/logout` | Revoke current session |
| Student | `GET /student/me` | Profile, current class/year, permitted guardian names |
| Student | `GET /student/me/dashboard` | Recorded summaries, today's timetable, upcoming work, announcements, unread count |
| Student | `GET /student/me/attendance?from=&to=` | Attendance history |
| Student | `GET /student/me/assignments` | Published work and this student's submission state |
| Student | `GET /student/me/materials` | Class materials and text or file metadata |
| Student | `GET /student/me/timetable?date=YYYY-MM-DD` | Daily timetable |
| Student | `GET /student/me/announcements` | School, class, and student announcements |
| Student | `GET /student/me/progress` | Grades and four skill assessments |
| Student | `GET /student/me/notifications` | Own notifications |
| Student | `PATCH /student/me/notifications/{id}/read` | Mark an owned notification read |
| Student | `GET /student/me/weekly-report?weekStart=YYYY-MM-DD` | Summary sourced from recorded data |
| Student | `POST /student/me/assistant` | Body: `{ "question": "..." }`; answers from the student's assigned lesson materials; requires configured `OPENAI_API_KEY` and `OPENAI_MODEL` |
| Parent | `GET /parent/me/children` | Linked children and current class |
| Parent | `GET /parent/me/children/{studentId}/dashboard` | Child overview, attendance, work, grades, recommendations, movement |
| Parent | `GET /parent/me/children/{studentId}/attendance` | Child attendance |
| Parent | `GET /parent/me/children/{studentId}/assignments` | Child work and submission state |
| Parent | `GET /parent/me/children/{studentId}/behavior-reports` | Reports marked parent-visible |
| Parent | `GET /parent/me/children/{studentId}/recommendations` | Recommendations and completion state |
| Parent | `PATCH /parent/me/recommendations/{id}` | Body: `{ "status": "OPEN\|IN_PROGRESS\|COMPLETED", "note": "..." }` |
| Parent | `GET /parent/me/children/{studentId}/arrival-departure` | Staff-recorded child movements |
| Parent | `GET /parent/me/children/{studentId}/fees` | Linked child's charges and this parent's allocations |
| Parent | `GET /parent/me/children/{studentId}/star-of-week` | Current class recognition for the linked child |
| Parent | `GET /parent/me/children/{studentId}/weekly-report` | Teacher-approved weekly summary and metrics |
| Parent | `GET /parent/me/notifications` | Own notifications |
| Parent | `PATCH /parent/me/notifications/{id}/read` | Mark an owned notification read |
| Parent | `GET /parent/me/conversations` | Parent–teacher conversations |
| Parent | `POST /parent/me/conversations` | Body: studentId, teacherId, message; teacher must teach the child's class |
| Parent | `GET /parent/me/conversations/{id}/messages` | Read a conversation as a participant |
| Parent | `POST /parent/me/conversations/{id}/messages` | Body: `{ "body": "..." }` |
| Parent | `GET /parent/me/children/{studentId}/teachers` | Teachers assigned to the linked child's current class |
| Parent | `GET /parent/me/feedback` | Feedback sent by this parent |
| Parent | `POST /parent/me/feedback` | Send school feedback, optionally for a teacher; child must be linked |
| Teacher | `GET /teacher/me/classes` | Assigned classes and years |
| Teacher | `GET /teacher/me/teaching-assignments` | Assigned class, subject, year, and term records for teacher forms |
| Teacher | `POST /teacher/me/ai-feedback` | Body: `{ "studentId": "...", "focus": "..." }`; returns an AI draft from assigned student's aggregated recorded data for teacher review; requires configured `OPENAI_API_KEY` and `OPENAI_MODEL` |
| Teacher | `GET /teacher/me/classes/{classId}/students` | Students in an assigned class |
| Teacher | `GET /teacher/me/timetable` | Teacher schedule |
| Teacher | `GET` / `POST /teacher/me/assignments` | Read or create classwork/homework for assigned subject/class |
| Teacher | `GET` / `POST /teacher/me/materials` | Read or publish class materials |
| Teacher | `GET` / `POST /teacher/me/classes/{classId}/attendance` | Read or record assigned class attendance |
| Teacher | `GET` / `POST /teacher/me/assessments` | Read or create assessment for assigned subject and term |
| Teacher | `POST /teacher/me/grades` | Record/update score for own assessment and enrolled student |
| Teacher | `GET` / `POST /teacher/me/announcements` | Read or publish to an assigned class |
| Teacher | `POST /teacher/me/recommendations` | Create recommendation for a student in an assigned class |
| Teacher | `POST /teacher/me/skills` | Record a reading, writing, listening, or speaking assessment for an assigned student |
| Teacher | `GET /teacher/me/classes/{classId}/behavior-reports` | Read reports for an assigned class |
| Teacher | `POST /teacher/me/behavior-reports` | Record a behavior report and set parent visibility |
| Teacher | `POST /teacher/me/weekly-reports` | Save an approved weekly summary with metrics calculated from school records |
| Teacher | `GET /teacher/me/conversations` | Parent conversations for this teacher |
| Teacher | `GET` / `POST /teacher/me/conversations/{id}/messages` | Read or send a participant message |
| Teacher | `GET /teacher/me/reports` | Attendance/grade summaries for assigned classes |
| Teacher | `GET /teacher/me/attendance` | Read this teacher's attendance status for a date (today by default) |
| Teacher | `POST /teacher/me/attendance` | Record this teacher's status for a date |
| Teacher | `GET /teacher/me/activities` | Student activities for students in assigned classes |
| Teacher | `POST /teacher/me/activities` | Record an activity for a student in an assigned class |
| Admin | `GET /admin/students?search=` | Search school students |
| Admin | `POST /admin/students` | Create a student profile; optionally attach a login and class/year enrollment |
| Admin | `PATCH` / `DELETE /admin/students/{id}` | Update or deactivate a student profile/login |
| Admin | `GET`, `POST`, `PATCH`, `DELETE /admin/parents` | Manage parent accounts; removal deactivates sign-in |
| Admin | `GET`, `POST`, `PATCH`, `DELETE /admin/teachers` | Manage teacher accounts; removal deactivates sign-in |
| Admin | `GET`, `POST`, `PATCH`, `DELETE /admin/administrators` | Provision and manage admin accounts |
| Admin | `GET`, `POST`, `PATCH`, `DELETE /admin/classes` | Manage active class sections; removal archives the class |
| Admin | `GET` / `POST /admin/academic-years` | List or create year with terms |
| Admin | `GET`, `POST`, `PATCH`, `DELETE /admin/subjects` | Manage active subjects; removal archives the subject |
| Admin | `GET`, `POST`, `DELETE /admin/parent-students` | Link or unlink a parent and student |
| Admin | `POST /admin/teacher-assignments` | Link teacher, class, subject, year, and optional term |
| Admin | `GET /admin/student-accounts` | List student logins without password hashes |
| Admin | `PATCH /admin/student-accounts/{studentId}` | Set account email and temporary password (stored as hash) |
| Admin | `GET` / `POST /admin/announcements` | Read or publish school/class/role announcements |
| Admin | `GET /admin/school-structure` | School, classes, staff, subjects, and years |
| Admin | `GET /admin/reports` | School counts and aggregates |
| Admin | `GET /admin/students/{id}/arrival-departure` | Read a school's student movement history |
| Admin | `POST /admin/arrival-departure` | Record an arrival/departure event as school staff |
| Admin | `GET /admin/fees` | School fee types, charges, and payment ledger |
| Admin | `POST /admin/fee-types` | Create a fee category |
| Admin | `POST /admin/charges` | Add a charge to a school student |
| Admin | `POST /admin/payments` | Record a received payment and allocate it across the parent's linked charges |
| Admin | `GET /admin/parent-feedback` | Review school feedback |
| Admin | `PATCH /admin/parent-feedback/{id}` | Resolve or reopen feedback |
| Admin | `GET /admin/teacher-attendance?date=` | Review teacher attendance for a date |
| Admin | `PATCH /admin/teacher-attendance/{id}` | Correct a teacher attendance status |
| Admin | `GET /admin/student-activities` | Review extracurricular activity records |
| Admin | `POST /admin/student-activities` | Record a school activity for a student |
| Admin | `GET /admin/teacher-activities` | Read the audit trail of teacher actions |

## Validation and errors

Request DTOs reject unknown fields and malformed values. Errors use `{ "statusCode": 400, "message": "...", "error": "Bad Request" }`. `401` means missing/expired session; `403` means role, ownership, or CSRF rules failed; `404` means the record is unavailable. Empty data returns an empty array or `null`, never invented grades or attendance.

## Integration example

```ts
const csrf = document.cookie.match(/(?:^|; )caresync\.csrf=([^;]+)/)?.[1];
const response = await fetch(process.env.NEXT_PUBLIC_API_BASE_URL + '/student/me/dashboard', {
  credentials: 'include',
  headers: csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {},
});
```

Students cannot send direct teacher messages. Parent and teacher messages are available only to conversation participants. See `DATABASE_SCHEMA.md` for canonical record ownership.

# caresync student module: API contract draft

Status: **Draft for the team to review.** The routes and examples below are proposals, not a claim about the shared backend. Use the team's existing routes and login/session rules where they already exist.

## Ownership and access

The shared school system remains the source of truth for students, parents/guardians, teachers, classes, subjects, academic years, and enrollments. caresync reads these records using their shared IDs; it does not create duplicate core records.

Every student request must be authorized by the server from the signed-in session. The browser must not choose a student ID to read another student's data. Use the platform's existing authentication and authorization method; do not add a separate student password store or expose service/AI keys in browser code.

Students can view school and teacher announcements, assignments, learning materials, timetable, attendance, grades, teacher feedback, approved recommendations, and notifications. Attendance and teacher-owned content remain read-only for students. No student-to-teacher direct messaging.

## Data the student module needs

- Student profile: shared student ID, display name, allowed profile fields, class/section, academic year, subjects, and permitted guardian details.
- Dashboard: day timetable, upcoming activities and deadlines, recent announcements/notifications, attendance summary, and teacher-recorded academic progress.
- Materials: teacher-owned files and their subject, topic, class, academic year, type, access URL, and metadata.
- Assignments: teacher-authored instructions, subject, assigned/due times, status, and submission status if the school enables submissions.
- Assessments: grades and Reading/Writing/Listening/Speaking results from teacher assessments or approved calculations.
- Reports: weekly summaries based only on recorded attendance, coursework, assessment, and skill data.

## Proposed student-scoped routes

Prefer the shared API's established naming and versioning. If it has no equivalent, review these candidates with the backend team:

| Method | Candidate route | Purpose |
| --- | --- | --- |
| GET | /api/v1/student/me | Current student's permitted profile and enrollment |
| GET | /api/v1/student/me/dashboard | Dashboard summary |
| GET | /api/v1/student/me/materials | Materials; optional subject, topic, and type filters |
| GET | /api/v1/student/me/assignments | Homework/classwork; optional status filter |
| GET | /api/v1/student/me/timetable?week=YYYY-MM-DD | Assigned weekly timetable |
| GET | /api/v1/student/me/announcements | School and assigned-class announcements |
| GET | /api/v1/student/me/attendance?from=YYYY-MM-DD&to=YYYY-MM-DD | Attendance history |
| GET | /api/v1/student/me/progress | Grades and teacher-recorded skill assessments |
| GET | /api/v1/student/me/notifications | Student notifications |
| PATCH | /api/v1/student/me/notifications/{notificationId} | Mark an owned notification read |
| GET | /api/v1/student/me/weekly-report?week=YYYY-MM-DD | Weekly summary from recorded data |

Do not expose a route that accepts an arbitrary student ID for student-facing reads. The server derives the current student from the authenticated session and verifies ownership on every request.

## Response shapes to align with the team

Responses should use the shared IDs (studentId, classId, subjectId, teacherId, academicYearId) and ISO 8601 timestamps with time zones. Suggested fields for review:

- dashboard: student, academicProgress, attendanceSummary, todayTimetable[], upcomingActivities[], recentAnnouncements[], unreadNotificationCount.
- material: id, title, subjectId, classId, academicYearId, topic, type, publishedAt, fileUrl.
- assignment: id, title, subjectId, instructions, assignedAt, dueAt, status, optional submissionStatus.
- skillAssessment: skill, scorePercent, level, assessedAt, assessedByTeacherId.
- notification: id, kind, title, createdAt, readAt.

The UI should handle empty lists and unavailable files without inventing grades, attendance, announcements, or progress values.

## Questions to settle before backend work

1. What is the shared API base URL and version for local development?
2. How does student login work, and how does the API pass the signed-in role/session to this module?
3. Which shared student, enrollment, class, subject, teacher, and academic-year ID names should the front end use?
4. Are assignment submissions enabled, and what file/size rules apply?
5. Which AI service and teacher-approved materials/resources may the server send to it?
6. Which profile and guardian fields may students see?

Until these are agreed, the app keeps data areas in clear empty states and does not create student database tables or duplicate records.

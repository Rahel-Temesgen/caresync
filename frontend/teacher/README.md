# Teacher module

This is the teacher-facing caresync frontend, separated from the Parent and Student apps.

## Current scope

- Responsive teacher dashboard and navigation for classes, timetable, assignments, materials, attendance, assessments, announcements, feedback, reports, notifications, and profile.
- Light and dark theme stored separately from the other portals.
- Clear empty states until the shared school API is connected.
- No fabricated student records or direct-message inbox.

Teacher actions that create or change school records must be connected to the shared API and limited to classes assigned to the signed-in teacher.

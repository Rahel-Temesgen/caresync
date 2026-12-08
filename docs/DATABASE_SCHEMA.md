# Shared database schema planning

This repository is organized around the school's shared backend and canonical records. No database tables are created by the student frontend.

## Shared records

The school system should own the canonical records and IDs for:

- Students and permitted profile fields
- Parents or guardians and their authorized student relationships
- Teachers
- Classes, sections, and enrollments
- Subjects and academic years

The student module should read these records through the shared API. It should not create copies or assign its own IDs.

## Student-related data

The shared system may expose learning materials, homework/classwork, submissions if enabled, timetables, staff-entered attendance, grades, assessments, four-skill results, announcements, notifications, and weekly reports. Their schema, ownership, retention, and access rules must match the existing backend rather than being designed independently here.

## Decisions needed

Before writing migrations or ORM models, the backend team should confirm the database technology, existing schema and naming conventions, canonical identifiers, file-storage approach, and how student authorization is enforced. See API_CONTRACT.md for the API questions.

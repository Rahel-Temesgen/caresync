export const teacherSections = {
  classes: { title: "My classes", description: "Review classes and student rosters assigned by the school.", empty: "Your assigned classes will appear here after the school system is connected." },
  timetable: { title: "Timetable", description: "See your teaching schedule and room details.", empty: "Your approved teaching timetable will appear here when available." },
  assignments: { title: "Homework & classwork", description: "Manage teacher-created activities and student completion.", empty: "Assignments and classwork will load from the shared school system." },
  materials: { title: "Learning materials", description: "Organize learning resources for your assigned classes.", empty: "Materials you are authorized to manage will appear here after connection." },
  attendance: { title: "Attendance", description: "Record and review attendance for your assigned classes.", empty: "Assigned class attendance records will appear here after sign-in is connected." },
  assessments: { title: "Grades & assessments", description: "Review assessment records and student progress.", empty: "Assessment records for your assigned students will appear here." },
  announcements: { title: "Announcements", description: "View class and school notices relevant to your classes.", empty: "Announcements available to your teacher account will appear here." },
  feedback: { title: "Feedback & recommendations", description: "Share approved learning feedback with students and parents.", empty: "Your teacher feedback and recommendations will appear here." },
  reports: { title: "Reports", description: "Review reports generated from school records.", empty: "Reports for your assigned classes will appear here when available." },
  notifications: { title: "Notifications", description: "Review updates about classes, assignments, and schedules.", empty: "Teacher notifications will appear here after the shared API is connected." },
  profile: { title: "Teacher profile", description: "View your school-managed profile and class assignments.", empty: "Your teacher profile will appear here after school sign-in is connected." },
  activities: { title: "Extracurricular activities", description: "Record clubs, sports, events, and student participation.", empty: "No student activities have been recorded yet." },
} as const;

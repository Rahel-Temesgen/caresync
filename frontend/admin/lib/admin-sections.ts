export const adminSections = {
  students: { title: "Students", description: "Manage school-registered student profiles and accounts.", empty: "Student records managed by the school will appear here after the shared system is connected." },
  parents: { title: "Parents", description: "Manage parent accounts and family contacts.", empty: "Parent records will appear here." },
  teachers: { title: "Teachers", description: "Manage teacher accounts and school staff profiles.", empty: "Teacher records will appear here." },
  administrators: { title: "Administrators", description: "Manage access for school administrator accounts.", empty: "Administrator accounts will appear here." },
  classes: { title: "Classes & sections", description: "Review classes, sections, and student assignments.", empty: "School classes and enrollments will appear here when available." },
  "academic-years": { title: "Academic years", description: "Manage school academic-year records.", empty: "Academic years configured by the school will appear here." },
  subjects: { title: "Subjects", description: "Manage the subjects available in the school structure.", empty: "School subjects will appear here after connection." },
  accounts: { title: "Student accounts", description: "Review school-managed student account records.", empty: "Student account records will appear here for authorized administrators." },
  announcements: { title: "School announcements", description: "Review school-wide announcements and publication status.", empty: "School announcements will appear here after they are published through the shared system." },
  "school-structure": { title: "School structure", description: "Review the academic structure managed by the school.", empty: "School structure records will appear here when connected." },
  reports: { title: "School reports", description: "Review reports available to your administrator role.", empty: "Authorized school reports will appear here when available." },
  notifications: { title: "Notifications", description: "Review important school-system updates.", empty: "Administrator notifications will appear here after the shared API is connected." },
  profile: { title: "Administrator profile", description: "View the school-managed administrator profile.", empty: "Your administrator profile will appear after sign-in is connected." },
} as const;


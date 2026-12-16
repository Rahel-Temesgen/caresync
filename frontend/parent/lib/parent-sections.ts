export const parentSections = {
  children: { title: "My children", description: "View school information for children linked to your parent account.", empty: "Linked student profiles will appear here after the school account is connected." },
  attendance: { title: "Attendance", description: "Follow daily attendance and arrival or departure updates.", empty: "Attendance and arrival/departure records from school staff will appear here." },
  homework: { title: "Homework & assignments", description: "See assigned work, due dates, and completion updates.", empty: "Homework and assignment details will appear here when teachers publish them." },
  recommendations: { title: "Teacher recommendations", description: "Review approved guidance shared by your child's teachers.", empty: "Teacher recommendations approved for parent viewing will appear here." },
  "arrival-departure": { title: "Arrival & departure", description: "Review school-recorded arrival and departure notifications.", empty: "Arrival and departure updates will appear here when recorded by school staff." },
  "behavior-reports": { title: "Behavior reports", description: "Read reports that the school has approved for parent access.", empty: "Behavior reports shared by authorized school staff will appear here." },
  notifications: { title: "Notifications", description: "Review important school updates for your linked children.", empty: "Parent notifications will appear here after the school system is connected." },
  profile: { title: "Parent profile", description: "View the account and guardian details permitted by your school.", empty: "Your school-managed parent profile will appear here after sign-in is connected." },
} as const;

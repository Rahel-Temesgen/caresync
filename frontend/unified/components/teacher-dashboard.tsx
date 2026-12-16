"use client";
import Link from "next/link";
import { Bell, BookOpen, CalendarDays, ClipboardList, FileText, GraduationCap, House, Moon, Sun, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";

const navItems = [
  { label: "Overview", href: "/teacher/", icon: House, active: true },
  { label: "My classes", href: "/teacher/classes", icon: UsersRound },
  { label: "Timetable", href: "/teacher/timetable", icon: CalendarDays },
  { label: "Homework & classwork", href: "/teacher/assignments", icon: ClipboardList },
  { label: "Learning materials", href: "/teacher/materials", icon: BookOpen },
  { label: "Attendance", href: "/teacher/attendance", icon: CalendarDays },
  { label: "Grades & assessments", href: "/teacher/assessments", icon: GraduationCap },
  { label: "Announcements", href: "/teacher/announcements", icon: Bell },
  { label: "Feedback & recommendations", href: "/teacher/feedback", icon: FileText },
  { label: "Reports", href: "/teacher/reports", icon: FileText },
];
function Summary({ label, note, icon: Icon, tone }: { label: string; note: string; icon: typeof House; tone: string }) {
  return <article className="summary-card"><div className="card-top"><span>{label}</span><span className={"card-icon " + tone}><Icon size={17}/></span></div><strong className="empty-value">—</strong><p>{note}</p></article>;
}
export function TeacherDashboard() {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href="/teacher/"><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">TEACHER PORTAL</p><nav className="nav-list" aria-label="Teacher navigation">{navItems.map(({ label, href, icon: Icon, active }) => <Link href={href} className={active ? "nav-link active" : "nav-link"} key={href} aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}<p className="nav-heading">ACCOUNT</p><Link href="/teacher/notifications" className="nav-link"><Bell size={18}/><span>Notifications</span></Link><Link href="/teacher/profile" className="nav-link"><GraduationCap size={18}/><span>Teacher profile</span></Link></nav><div className="sidebar-note"><span className="note-icon"><BookOpen size={17}/></span><div><strong>Teaching tools</strong><span>School-shared classroom information.</span></div></div></aside>
  <main className="main-content"><header className="topbar"><div className="breadcrumb">Teacher portal <span>/</span> Overview</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><Link className="icon-button" href="/teacher/notifications" aria-label="View notifications"><Bell size={18}/></Link></div></header>
  <section className="greeting-block"><p className="date-label">caresync teacher module</p><h1>Your teaching overview</h1><p className="greeting-copy">Classes, schedules, and learning records from your school.</p></section>
  <section className="notice-banner"><span className="notice-icon"><UsersRound size={18}/></span><div><strong>Teacher account is waiting for school data</strong><p>Assigned classes and student records will load from the shared school system after sign-in is connected.</p></div></section>
  <section className="summary-grid" aria-label="Teaching overview"><Summary label="Assigned classes" note="School-assigned classes" icon={UsersRound} tone="violet"/><Summary label="Attendance to record" note="For your assigned lessons" icon={CalendarDays} tone="pink"/><Summary label="Upcoming activities" note="Teacher-created assignments" icon={ClipboardList} tone="peach"/><Summary label="Recent assessments" note="Recorded student progress" icon={GraduationCap} tone="violet"/></section>
  <section className="content-grid"><article className="content-panel"><div className="panel-heading"><div><h2>Today’s timetable</h2><p>Lessons assigned to you</p></div><CalendarDays size={18}/></div><div className="empty-state"><span className="empty-state-icon"><CalendarDays size={19}/></span><p>Your teaching timetable will appear here when provided by the school.</p></div></article><article className="content-panel"><div className="panel-heading"><div><h2>Classroom updates</h2><p>Announcements and school notices</p></div><Bell size={18}/></div><div className="empty-state"><span className="empty-state-icon"><Bell size={19}/></span><p>Updates for your assigned classes will appear here.</p></div></article></section>
  <section className="content-panel privacy-panel"><div className="panel-heading"><div><h2>Student records</h2><p>Access is limited to classes assigned to your account.</p></div><FileText size={18}/></div><div className="empty-state compact"><p>Student rosters and assessment records will appear after the school API is connected.</p></div></section>
  </main></div>;
}

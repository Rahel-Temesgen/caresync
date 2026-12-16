"use client";
import Link from "next/link";
import { Bell, BookOpen, CalendarDays, ClipboardList, FileText, GraduationCap, House, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";
import type { teacherSections } from "../lib/teacher-sections";

type SectionKey = keyof typeof teacherSections;
const links: { href: string; label: string; icon: typeof House; key?: SectionKey }[] = [
  { href: "/", label: "Overview", icon: House },
  { href: "/classes", label: "My classes", icon: UsersRound, key: "classes" },
  { href: "/timetable", label: "Timetable", icon: CalendarDays, key: "timetable" },
  { href: "/assignments", label: "Homework & classwork", icon: ClipboardList, key: "assignments" },
  { href: "/materials", label: "Learning materials", icon: BookOpen, key: "materials" },
  { href: "/attendance", label: "Attendance", icon: CalendarDays, key: "attendance" },
  { href: "/assessments", label: "Grades & assessments", icon: GraduationCap, key: "assessments" },
  { href: "/announcements", label: "Announcements", icon: Bell, key: "announcements" },
  { href: "/feedback", label: "Feedback & recommendations", icon: FileText, key: "feedback" },
  { href: "/reports", label: "Reports", icon: FileText, key: "reports" },
  { href: "/notifications", label: "Notifications", icon: Bell, key: "notifications" },
  { href: "/profile", label: "Teacher profile", icon: GraduationCap, key: "profile" },
];
export function TeacherSectionPage({ section, activeKey }: { section: (typeof teacherSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">TEACHER PORTAL</p><nav className="nav-list" aria-label="Teacher navigation">{links.map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}</nav></aside>
    <main className="main-content"><header className="topbar"><div className="breadcrumb"><Link href="/">Teacher portal</Link><span>/</span>{section.title}</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? "◐" : "☼"}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><Link className="icon-button" href="/notifications" aria-label="View notifications"><Bell size={18}/></Link></div></header><section className="greeting-block"><p className="date-label">caresync teacher module</p><h1>{section.title}</h1><p className="greeting-copy">{section.description}</p></section><section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>{section.empty}</p></section></main></div>;
}

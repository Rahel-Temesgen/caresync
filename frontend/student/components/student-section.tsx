"use client";

import Link from "next/link";
import { Bell, BookOpen, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, LayoutDashboard, Moon, Sun, TrendingUp } from "lucide-react";
import { useTheme } from "./theme-provider";
import type { studentSections } from "../lib/student-sections";

type SectionKey = keyof typeof studentSections;
const links: { href: string; label: string; icon: typeof LayoutDashboard; key?: SectionKey }[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/learning-materials", label: "Learning materials", icon: BookOpen, key: "learning-materials" },
  { href: "/assignments", label: "Homework & classwork", icon: ClipboardList, key: "assignments" },
  { href: "/timetable", label: "Timetable", icon: CalendarDays, key: "timetable" },
  { href: "/announcements", label: "Announcements", icon: Bell, key: "announcements" },
  { href: "/attendance", label: "Attendance", icon: CheckCircle2, key: "attendance" },
  { href: "/progress", label: "Academic progress", icon: TrendingUp, key: "progress" },
  { href: "/ai-assistant", label: "AI learning assistant", icon: BookOpen, key: "ai-assistant" },
  { href: "/weekly-report", label: "Weekly learning report", icon: TrendingUp, key: "weekly-report" },
  { href: "/profile", label: "My profile", icon: GraduationCap, key: "profile" },
  { href: "/notifications", label: "Notifications", icon: Bell, key: "notifications" },
];

export function StudentSectionPage({ section, activeKey }: { section: (typeof studentSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <nav className="nav-list" aria-label="Student navigation">
        <p className="nav-heading">LEARNING</p>
        {links.slice(0, 9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
        <p className="nav-heading space-top">YOUR ACCOUNT</p>
        {links.slice(9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
      </nav>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><Link href="/">Student portal</Link><span>/</span>{section.title}</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><span className="avatar" aria-label="Student profile">ST</span></div></header>
      <section className="greeting-block"><p className="date-label">caresync student module</p><h1>{section.title}</h1><p className="greeting-copy">{section.description}</p></section>
      <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>{section.empty}</p></section>
    </main>
  </div>;
}

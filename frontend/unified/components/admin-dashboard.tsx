"use client";
import Link from "next/link";
import { Bell, BookOpen, CalendarDays, FileText, GraduationCap, House, Megaphone, Moon, Settings, Sun, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";

const navItems = [
  { label: "Overview", href: "/admin/", icon: House, active: true },
  { label: "Students", href: "/admin/students", icon: UsersRound },
  { label: "Parents", href: "/admin/parents", icon: UsersRound },
  { label: "Teachers", href: "/admin/teachers", icon: UsersRound },
  { label: "Administrators", href: "/admin/administrators", icon: Settings },
  { label: "Classes & sections", href: "/admin/classes", icon: GraduationCap },
  { label: "Academic years", href: "/admin/academic-years", icon: CalendarDays },
  { label: "Subjects", href: "/admin/subjects", icon: BookOpen },
  { label: "Student accounts", href: "/admin/accounts", icon: Settings },
  { label: "School announcements", href: "/admin/announcements", icon: Megaphone },
  { label: "School structure", href: "/admin/school-structure", icon: GraduationCap },
  { label: "School reports", href: "/admin/reports", icon: FileText },
];
function Summary({ label, note, icon: Icon, tone }: { label: string; note: string; icon: typeof House; tone: string }) {
  return <article className="summary-card"><div className="card-top"><span>{label}</span><span className={"card-icon " + tone}><Icon size={17}/></span></div><strong className="empty-value">—</strong><p>{note}</p></article>;
}
export function AdminDashboard() {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href="/admin/"><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">ADMIN PORTAL</p><nav className="nav-list" aria-label="Administrator navigation">{navItems.map(({ label, href, icon: Icon, active }) => <Link href={href} className={active ? "nav-link active" : "nav-link"} key={href} aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}<p className="nav-heading">ACCOUNT</p><Link href="/admin/notifications" className="nav-link"><Bell size={18}/><span>Notifications</span></Link><Link href="/admin/profile" className="nav-link"><UsersRound size={18}/><span>Administrator profile</span></Link></nav><div className="sidebar-note"><span className="note-icon"><Settings size={17}/></span><div><strong>School administration</strong><span>School-managed records in one place.</span></div></div></aside>
  <main className="main-content"><header className="topbar"><div className="breadcrumb">Admin portal <span>/</span> Overview</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><Link className="icon-button" href="/admin/notifications" aria-label="View notifications"><Bell size={18}/></Link></div></header>
  <section className="greeting-block"><p className="date-label">caresync school administration</p><h1>School overview</h1><p className="greeting-copy">Student accounts and academic structure managed by your school.</p></section>
  <section className="notice-banner"><span className="notice-icon"><Settings size={18}/></span><div><strong>Manage the school’s active records</strong><p>Students, families, teachers, classes, and subjects are maintained from the administration sections.</p></div></section>
  <section className="summary-grid" aria-label="School overview"><Summary label="Registered students" note="School-managed profiles" icon={UsersRound} tone="violet"/><Summary label="Classes & sections" note="Current school structure" icon={GraduationCap} tone="pink"/><Summary label="Academic year" note="School-configured year" icon={CalendarDays} tone="peach"/><Summary label="School announcements" note="Published through the school system" icon={Megaphone} tone="violet"/></section>
  <section className="content-grid"><article className="content-panel"><div className="panel-heading"><div><h2>Student records</h2><p>Registration and class assignments</p></div><UsersRound size={18}/></div><div className="empty-state"><span className="empty-state-icon"><UsersRound size={19}/></span><p>Student profiles and class assignments will appear here from the shared school system.</p></div></article><article className="content-panel"><div className="panel-heading"><div><h2>Academic structure</h2><p>Subjects, classes, and academic years</p></div><GraduationCap size={18}/></div><div className="empty-state"><span className="empty-state-icon"><BookOpen size={19}/></span><p>School-managed academic structure will appear here when connected.</p></div></article></section>
  <section className="content-panel privacy-panel"><div className="panel-heading"><div><h2>School announcements</h2><p>Published school-wide updates</p></div><Megaphone size={18}/></div><div className="empty-state compact"><span className="empty-state-icon"><Bell size={19}/></span><p>School announcements published by authorized administrators will appear here.</p></div></section>
  <p className="privacy-note">Administrative actions will be available only to authorized school accounts after role checks are connected.</p>
  </main></div>;
}

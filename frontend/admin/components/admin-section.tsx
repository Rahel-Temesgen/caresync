"use client";
import Link from "next/link";
import { Bell, BookOpen, CalendarDays, FileText, GraduationCap, House, Megaphone, Settings, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";
import type { adminSections } from "../lib/admin-sections";
import { PortalGate } from "./portal-auth";
import { AdminRecordManager } from "./admin-record-manager";

type SectionKey = keyof typeof adminSections;
const links: { href: string; label: string; icon: typeof House; key?: SectionKey }[] = [
  { href: "/", label: "Overview", icon: House },
  { href: "/students", label: "Students", icon: UsersRound, key: "students" },
  { href: "/parents", label: "Parents", icon: UsersRound, key: "parents" },
  { href: "/teachers", label: "Teachers", icon: UsersRound, key: "teachers" },
  { href: "/administrators", label: "Administrators", icon: Settings, key: "administrators" },
  { href: "/classes", label: "Classes & sections", icon: GraduationCap, key: "classes" },
  { href: "/academic-years", label: "Academic years", icon: CalendarDays, key: "academic-years" },
  { href: "/subjects", label: "Subjects", icon: BookOpen, key: "subjects" },
  { href: "/accounts", label: "Student accounts", icon: Settings, key: "accounts" },
  { href: "/announcements", label: "School announcements", icon: Megaphone, key: "announcements" },
  { href: "/school-structure", label: "School structure", icon: GraduationCap, key: "school-structure" },
  { href: "/reports", label: "School reports", icon: FileText, key: "reports" },
  { href: "/profile", label: "Administrator profile", icon: UsersRound, key: "profile" },
  { href: "/notifications", label: "Notifications", icon: Bell, key: "notifications" },
];
export function AdminSectionPage({ section, activeKey }: { section: (typeof adminSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  return <PortalGate role="ADMIN"><div className="app-shell"><aside className="sidebar"><Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">ADMIN PORTAL</p><nav className="nav-list" aria-label="Administrator navigation">{links.map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}</nav></aside>
  <main className="main-content"><header className="topbar"><div className="breadcrumb"><Link href="/">Admin portal</Link><span>/</span>{section.title}</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? "◐" : "☼"}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><Link className="icon-button" href="/notifications" aria-label="View notifications"><Bell size={18}/></Link></div></header><section className="greeting-block"><p className="date-label">caresync school administration</p><h1>{section.title}</h1><p className="greeting-copy">{section.description}</p></section>{activeKey === "students" || activeKey === "parents" || activeKey === "teachers" || activeKey === "classes" || activeKey === "subjects" || activeKey === "administrators" ? <AdminRecordManager kind={activeKey}/> : <section className="content-panel section-empty"><span className="empty-state-icon"><Settings size={19}/></span><p>{section.empty}</p></section>}</main></div></PortalGate>;
}


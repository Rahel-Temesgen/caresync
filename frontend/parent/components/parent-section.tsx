"use client";

import Link from "next/link";
import { Bell, CalendarCheck, ClipboardList, FileText, GraduationCap, HeartHandshake, House, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";
import type { parentSections } from "../lib/parent-sections";

type SectionKey = keyof typeof parentSections;
const links: { href: string; label: string; icon: typeof House; key?: SectionKey }[] = [
  { href: "/", label: "Overview", icon: House },
  { href: "/children", label: "My children", icon: UsersRound, key: "children" },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck, key: "attendance" },
  { href: "/homework", label: "Homework & assignments", icon: ClipboardList, key: "homework" },
  { href: "/recommendations", label: "Recommendations", icon: HeartHandshake, key: "recommendations" },
  { href: "/arrival-departure", label: "Arrival & departure", icon: Bell, key: "arrival-departure" },
  { href: "/behavior-reports", label: "Behavior reports", icon: FileText, key: "behavior-reports" },
  { href: "/notifications", label: "Notifications", icon: Bell, key: "notifications" },
  { href: "/profile", label: "Parent profile", icon: GraduationCap, key: "profile" },
];

export function ParentSectionPage({ section, activeKey }: { section: (typeof parentSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <p className="role-label">PARENT PORTAL</p>
      <nav className="nav-list" aria-label="Parent navigation">
        {links.map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? "nav-link active" : "nav-link"} aria-current={key === activeKey ? "page" : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
      </nav>
      <div className="sidebar-note"><span className="note-icon"><HeartHandshake size={17}/></span><div><strong>Family updates</strong><span>School-shared information in one place.</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><Link href="/">Parent portal</Link><span>/</span>{section.title}</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? "◐" : "☼"}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><Link className="icon-button" href="/notifications" aria-label="View notifications"><Bell size={18}/></Link><span className="avatar" aria-label="Parent account">P</span></div></header>
      <section className="greeting-block"><p className="date-label">caresync parent module</p><h1>{section.title}</h1><p className="greeting-copy">{section.description}</p></section>
      <section className="content-panel section-empty"><span className="empty-state-icon"><UsersRound size={19}/></span><p>{section.empty}</p></section>
    </main>
  </div>;
}

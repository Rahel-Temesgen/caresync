"use client";

import Link from "next/link";
import { Bell, CalendarCheck, ClipboardList, FileText, HeartHandshake, House, Moon, Sun, UsersRound } from "lucide-react";
import { useTheme } from "./theme-provider";

const navItems = [
  { label: "Overview", href: "/parent/", icon: House, active: true },
  { label: "My children", href: "/parent/children", icon: UsersRound },
  { label: "Attendance", href: "/parent/attendance", icon: CalendarCheck },
  { label: "Homework & assignments", href: "/parent/homework", icon: ClipboardList },
  { label: "Recommendations", href: "/parent/recommendations", icon: HeartHandshake },
  { label: "Arrival & departure", href: "/parent/arrival-departure", icon: Bell },
  { label: "Behavior reports", href: "/parent/behavior-reports", icon: FileText },
];

function EmptyValue({ label, note, icon: Icon, tone }: { label: string; note: string; icon: typeof UsersRound; tone: string }) {
  return <article className="summary-card"><div className="card-top"><span>{label}</span><span className={"card-icon " + tone}><Icon size={17}/></span></div><strong className="empty-value">—</strong><p>{note}</p></article>;
}

export function ParentDashboard() {
  const { theme, toggleTheme } = useTheme();
  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/parent/"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <p className="role-label">PARENT PORTAL</p>
      <nav className="nav-list" aria-label="Parent navigation">
        {navItems.map(({ label, href, icon: Icon, active }) => <Link href={href} className={active ? "nav-link active" : "nav-link"} key={href} aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
        <p className="nav-heading">ACCOUNT</p>
        <Link href="/parent/notifications" className="nav-link"><Bell size={18} strokeWidth={1.8}/><span>Notifications</span></Link>
        <Link href="/parent/profile" className="nav-link"><UsersRound size={18} strokeWidth={1.8}/><span>Parent profile</span></Link>
      </nav>
      <div className="sidebar-note"><span className="note-icon"><HeartHandshake size={17}/></span><div><strong>Family updates</strong><span>School-shared information in one place.</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Parent portal <span>/</span> Overview</div><div className="top-actions">
        <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button>
        <Link className="icon-button" href="/parent/notifications" aria-label="View notifications"><Bell size={18}/></Link><span className="avatar" aria-label="Parent account">P</span>
      </div></header>
      <section className="greeting-block"><p className="date-label">caresync parent module</p><h1>Your family overview</h1><p className="greeting-copy">School updates for the children linked to your account.</p></section>
      <section className="notice-banner"><span className="notice-icon"><UsersRound size={18}/></span><div><strong>Parent access is waiting for school data</strong><p>Once the shared school account is connected, you’ll see only children the school has linked to you.</p></div></section>
      <section className="summary-grid" aria-label="Family summary">
        <EmptyValue label="Linked children" note="No student profiles loaded" icon={UsersRound} tone="violet"/>
        <EmptyValue label="Attendance" note="Records from school staff" icon={CalendarCheck} tone="pink"/>
        <EmptyValue label="Upcoming homework" note="Teacher-assigned work" icon={ClipboardList} tone="peach"/>
        <EmptyValue label="Unread updates" note="School and teacher notices" icon={Bell} tone="violet"/>
      </section>
      <section className="content-grid">
        <article className="content-panel"><div className="panel-heading"><div><h2>Children’s progress</h2><p>Teacher-recorded learning updates</p></div><HeartHandshake size={18}/></div><div className="empty-state"><span className="empty-state-icon"><UsersRound size={19}/></span><p>Progress for linked children will appear here when shared by the school.</p></div></article>
        <article className="content-panel"><div className="panel-heading"><div><h2>Arrival & departure</h2><p>Updates recorded by school staff</p></div><Bell size={18}/></div><div className="empty-state"><span className="empty-state-icon"><Bell size={19}/></span><p>There are no school arrival or departure updates to show yet.</p></div></article>
      </section>
      <section className="content-panel recommendations-panel"><div className="panel-heading"><div><h2>Teacher recommendations</h2><p>Only recommendations approved for parent viewing</p></div><HeartHandshake size={18}/></div><div className="empty-state compact"><span className="empty-state-icon"><FileText size={19}/></span><p>Approved recommendations will appear here when available.</p></div></section>
      <p className="privacy-note">Student details are provided by the school system. Parents can only view records linked to their account.</p>
    </main>
  </div>;
}



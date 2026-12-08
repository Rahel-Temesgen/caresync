"use client";
import { useEffect, useState } from "react";
import { Bell, BookOpen, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, LayoutDashboard, Moon, Sun, TrendingUp } from "lucide-react";
import { useTheme } from "./theme-provider";

function getGreeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
const navItems = [
  { label: "Overview", href: "/", icon: LayoutDashboard, active: true },
  { label: "Learning materials", href: "/learning-materials", icon: BookOpen },
  { label: "Homework & classwork", href: "/assignments", icon: ClipboardList },
  { label: "Timetable", href: "/timetable", icon: CalendarDays },
  { label: "Announcements", href: "/announcements", icon: Bell },
  { label: "Attendance", href: "/attendance", icon: CheckCircle2 },
  { label: "Academic progress", href: "/progress", icon: TrendingUp },
  { label: "AI learning assistant", href: "/ai-assistant", icon: BookOpen },
  { label: "Weekly learning report", href: "/weekly-report", icon: TrendingUp },
];

export function StudentDashboard() {
  const { theme, toggleTheme } = useTheme();
  const [greeting, setGreeting] = useState("Hello");
  const [today, setToday] = useState("");
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setGreeting(getGreeting(now));
      setToday(new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now));
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="caresync home"><span className="brand-mark">C.</span><span>caresync</span></a>
      <nav className="nav-list" aria-label="Student navigation">
        <p className="nav-heading">LEARNING</p>
        {navItems.map(({ label, href, icon: Icon, active }) => <a href={href} className={active ? "nav-link active" : "nav-link"} key={label} aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></a>)}
        <p className="nav-heading space-top">YOUR ACCOUNT</p>
        <a href="/profile" className="nav-link"><GraduationCap size={18}/><span>My profile</span></a>
        <a href="/notifications" className="nav-link"><Bell size={18}/><span>Notifications</span><i className="unread-dot"/></a>
      </nav>
      <div className="sidebar-note"><span className="note-icon"><BookOpen size={17}/></span><div><strong>Need a hand?</strong><span>School learning help</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Student portal <span>/</span> Overview</div><div className="top-actions">
        <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={"Switch to " + (theme === "light" ? "dark" : "light") + " mode"}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button>
        <a className="icon-button" href="/notifications" aria-label="View notifications"><Bell size={18}/><i/></a><div className="avatar" aria-label="Student profile">ST</div>
      </div></header>
      <section className="greeting-block"><p className="date-label">{today}</p><h1>{greeting}, Student <span className="wave">✦</span></h1><p className="greeting-copy">Here’s a quick look at your school day.</p></section>
      <section className="notice-banner"><span className="notice-icon"><CalendarDays size={18}/></span><div><strong>Student data will appear here</strong><p>Connect caresync to your school’s student API to load your timetable, progress, and assignments.</p></div></section>
      <section className="summary-grid" aria-label="Student summary">
        <article className="summary-card"><div className="card-top"><span>Academic progress</span><span className="card-icon violet"><TrendingUp size={17}/></span></div><strong className="empty-value">—</strong><p>Waiting for school data</p><div className="empty-track"/></article>
        <article className="summary-card"><div className="card-top"><span>Attendance</span><span className="card-icon pink"><CheckCircle2 size={17}/></span></div><strong className="empty-value">—</strong><p>This term</p><div className="empty-track"/></article>
        <article className="summary-card"><div className="card-top"><span>Next deadline</span><span className="card-icon peach"><CalendarDays size={17}/></span></div><strong className="empty-value">—</strong><p>No assignments loaded</p><div className="empty-track"/></article>
      </section>
      <section className="content-grid">
        <article className="content-panel"><div className="panel-heading"><div><h2>Today’s timetable</h2><p>Your scheduled classes</p></div><CalendarDays size={18}/></div><div className="empty-state"><span className="empty-state-icon"><CalendarDays size={19}/></span><p>Timetable will show when your school account is connected.</p></div></article>
        <article className="content-panel"><div className="panel-heading"><div><h2>Coming up</h2><p>Homework and classwork</p></div><ClipboardList size={18}/></div><div className="empty-state"><span className="empty-state-icon"><ClipboardList size={19}/></span><p>Assigned work will appear here once available.</p></div></article>
      </section>
      <section className="content-panel skills-panel"><div className="panel-heading"><div><h2>Your four skills</h2><p>Progress shared by your teachers</p></div><TrendingUp size={18}/></div><div className="skills-empty"><span>Reading</span><span>Writing</span><span>Listening</span><span>Speaking</span></div><p className="skills-note">Skill levels appear here after your teachers record assessments.</p></section>
    </main>
  </div>;
}




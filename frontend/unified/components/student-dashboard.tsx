'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, BookOpen, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Moon, Sun, TrendingUp } from 'lucide-react';
import { apiFetch, ApiError } from '../lib/api';
import { useTheme } from './theme-provider';
import { useLanguage, LanguageSelector } from './language-provider';

function getGreeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
const navItems = [
  { label: 'Overview', href: '/student', icon: LayoutDashboard, active: true },
  { label: 'Learning materials', href: '/student/learning-materials', icon: BookOpen },
  { label: 'Homework & classwork', href: '/student/assignments', icon: ClipboardList },
  { label: 'Timetable', href: '/student/timetable', icon: CalendarDays },
  { label: 'Announcements', href: '/student/announcements', icon: Bell },
  { label: 'Attendance', href: '/student/attendance', icon: CheckCircle2 },
  { label: 'Academic progress', href: '/student/progress', icon: TrendingUp },
  { label: 'AI learning assistant', href: '/student/ai-assistant', icon: BookOpen },
  { label: 'Weekly learning report', href: '/student/weekly-report', icon: TrendingUp },
];

type DashboardData = {
  student: { id: string; firstName: string; lastName: string };
  attendanceSummary: { percent: number | null; recordedDays: number } | null;
  academicProgress: { averagePercent: number | null; gradedItems: number } | null;
  todayTimetable: { id: string; startsAt: string; endsAt: string; room?: string; subject: string; teacher: string }[];
  upcomingActivities: { id: string; title: string; type: string; dueAt: string | null; subject: string; submissionStatus: string }[];
  recentAnnouncements: { id: string; title: string; body: string; publishedAt: string | null }[];
  unreadNotificationCount: number;
};

const shortDate = (value?: string | null) => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) : 'No due date';

export function StudentDashboard() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const [greeting, setGreeting] = useState('Hello');
  const [today, setToday] = useState('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setGreeting(getGreeting(now));
      setToday(new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now));
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    apiFetch<DashboardData>('/student/me/dashboard').then((result) => { if (mounted) setData(result); }).catch((error) => {
      if (!mounted) return;
      if (error instanceof ApiError && error.status === 401) { router.replace('/login/student'); return; }
      setLoadError(error instanceof Error ? error.message : 'Could not load school data.');
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [router]);

  async function logout() {
    setLoggingOut(true);
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* The session may already have expired. */ }
    router.replace('/login/student');
  }

  const firstName = data?.student.firstName || 'Student';
  const attendance = data?.attendanceSummary?.percent;
  const progress = data?.academicProgress?.averagePercent;
  const next = data?.upcomingActivities.find((item) => item.dueAt);

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/student" aria-label="caresync student home"><span className="brand-mark">C.</span><span>caresync</span></a>
      <nav className="nav-list" aria-label="Student navigation">
        <p className="nav-heading">LEARNING</p>
        {navItems.map(({ label, href, icon: Icon, active }) => <a href={href} className={active ? 'nav-link active' : 'nav-link'} key={label} aria-current={active ? 'page' : undefined}><Icon size={18} strokeWidth={1.8}/><span>{t(label)}</span></a>)}
        <p className="nav-heading space-top">YOUR ACCOUNT</p>
        <a href="/student/profile" className="nav-link"><GraduationCap size={18}/><span>My profile</span></a>
        <a href="/student/notifications" className="nav-link"><Bell size={18}/><span>Notifications</span>{Boolean(data?.unreadNotificationCount) && <i className="unread-dot"/>}</a>
      </nav>
      <div className="sidebar-note"><span className="note-icon"><BookOpen size={17}/></span><div><strong>Need a hand?</strong><span>School learning help</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">{t('Student')} portal <span>/</span> {t('Overview')}</div><div className="top-actions"><LanguageSelector />
        <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}<span>{t(theme === 'light' ? 'Dark mode' : 'Light mode')}</span></button>
        <a className="icon-button" href="/student/notifications" aria-label="View notifications"><Bell size={18}/>{Boolean(data?.unreadNotificationCount) && <i/>}</a>
        <button className="logout-button" type="button" onClick={logout} disabled={loggingOut} aria-label="Sign out"><LogOut size={16}/><span>{loggingOut ? 'Signing out' : 'Sign out'}</span></button>
        <div className="avatar" aria-label="Student profile">{firstName.slice(0, 1).toUpperCase()}</div>
      </div></header>
      <section className="greeting-block"><p className="date-label">{today}</p><h1>{greeting}, {firstName} <span className="wave">✦</span></h1><p className="greeting-copy">Here’s a quick look at your school day.</p></section>
      {loadError ? <section className="notice-banner"><span className="notice-icon"><CalendarDays size={18}/></span><div><strong>School data could not load</strong><p>{loadError}</p></div></section> : loading ? <section className="notice-banner"><span className="notice-icon"><CalendarDays size={18}/></span><div><strong>Connecting to your school</strong><p>Your dashboard is loading from the shared school records.</p></div></section> : null}
      <section className="summary-grid" aria-label="Student summary">
        <article className="summary-card"><div className="card-top"><span>{t('Academic progress')}</span><span className="card-icon violet"><TrendingUp size={17}/></span></div><strong className={progress == null ? 'empty-value' : ''}>{progress == null ? '—' : `${progress}%`}</strong><p>{data?.academicProgress?.gradedItems ? `From ${data.academicProgress.gradedItems} recorded assessments` : 'No grades recorded yet'}</p><div className="empty-track"/></article>
        <article className="summary-card"><div className="card-top"><span>{t('Attendance')}</span><span className="card-icon pink"><CheckCircle2 size={17}/></span></div><strong className={attendance == null ? 'empty-value' : ''}>{attendance == null ? '—' : `${attendance}%`}</strong><p>{data?.attendanceSummary?.recordedDays ? `Across ${data.attendanceSummary.recordedDays} recorded school days` : 'No attendance recorded yet'}</p><div className="empty-track"/></article>
        <article className="summary-card"><div className="card-top"><span>{t('Next deadline')}</span><span className="card-icon peach"><CalendarDays size={17}/></span></div><strong className={next ? '' : 'empty-value'}>{next ? shortDate(next.dueAt) : '—'}</strong><p>{next?.title || 'No upcoming assignment'}</p><div className="empty-track"/></article>
      </section>
      <section className="content-grid">
        <article className="content-panel"><div className="panel-heading"><div><h2>{t('Today’s timetable')}</h2><p>Your scheduled classes</p></div><CalendarDays size={18}/></div>{data?.todayTimetable.length ? <div className="dashboard-list">{data.todayTimetable.map((item) => <div className="dashboard-row" key={item.id}><time>{item.startsAt}</time><div><strong>{item.subject}</strong><span>{item.teacher}{item.room ? ` · ${item.room}` : ''}</span></div><small>{item.endsAt}</small></div>)}</div> : <div className="empty-state"><span className="empty-state-icon"><CalendarDays size={19}/></span><p>{loading ? 'Loading timetable…' : 'No classes are scheduled for today.'}</p></div>}</article>
        <article className="content-panel"><div className="panel-heading"><div><h2>Coming up</h2><p>Homework and classwork</p></div><ClipboardList size={18}/></div>{data?.upcomingActivities.length ? <div className="dashboard-list">{data.upcomingActivities.slice(0, 4).map((item) => <div className="dashboard-row activity-row" key={item.id}><span className="activity-marker"><ClipboardList size={16}/></span><div><strong>{item.title}</strong><span>{item.subject} · {item.type.toLowerCase()}</span></div><small>{shortDate(item.dueAt)}</small></div>)}</div> : <div className="empty-state"><span className="empty-state-icon"><ClipboardList size={19}/></span><p>{loading ? 'Loading assignments…' : 'No assignments are currently listed.'}</p></div>}</article>
      </section>
      <section className="content-panel skills-panel"><div className="panel-heading"><div><h2>School announcements</h2><p>Updates from your school</p></div><Bell size={18}/></div>{data?.recentAnnouncements.length ? <div className="dashboard-list">{data.recentAnnouncements.map((item) => <div className="announcement-row" key={item.id}><strong>{item.title}</strong><p>{item.body}</p>{item.publishedAt && <small>{shortDate(item.publishedAt)}</small>}</div>)}</div> : <p className="skills-note">{loading ? 'Loading announcements…' : 'No announcements are available right now.'}</p>}</section>
    </main>
  </div>;
}

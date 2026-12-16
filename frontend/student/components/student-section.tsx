'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bell, BookOpen, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Moon, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from './theme-provider';
import { apiFetch, ApiError } from '../lib/api';
import type { studentSections } from '../lib/student-sections';

type SectionKey = keyof typeof studentSections;
const links: { href: string; label: string; icon: typeof LayoutDashboard; key?: SectionKey }[] = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/learning-materials', label: 'Learning materials', icon: BookOpen, key: 'learning-materials' },
  { href: '/assignments', label: 'Homework & classwork', icon: ClipboardList, key: 'assignments' },
  { href: '/timetable', label: 'Timetable', icon: CalendarDays, key: 'timetable' },
  { href: '/announcements', label: 'Announcements', icon: Bell, key: 'announcements' },
  { href: '/attendance', label: 'Attendance', icon: CheckCircle2, key: 'attendance' },
  { href: '/progress', label: 'Academic progress', icon: TrendingUp, key: 'progress' },
  { href: '/ai-assistant', label: 'AI learning assistant', icon: BookOpen, key: 'ai-assistant' },
  { href: '/weekly-report', label: 'Weekly learning report', icon: TrendingUp, key: 'weekly-report' },
  { href: '/profile', label: 'My profile', icon: GraduationCap, key: 'profile' },
  { href: '/notifications', label: 'Notifications', icon: Bell, key: 'notifications' },
];
const routeBySection: Partial<Record<SectionKey, string>> = {
  'learning-materials': '/student/me/materials', assignments: '/student/me/assignments', timetable: '/student/me/timetable',
  announcements: '/student/me/announcements', attendance: '/student/me/attendance', progress: '/student/me/progress',
  profile: '/student/me', notifications: '/student/me/notifications', 'weekly-report': '/student/me/weekly-report',
};

type RecordValue = Record<string, any>;
function asRecords(section: SectionKey, data: any): RecordValue[] {
  if (section === 'progress' && data && !Array.isArray(data)) return [...(data.grades || []).map((x: any) => ({ ...x, recordKind: 'Grade' })), ...(data.skills || []).map((x: any) => ({ ...x, recordKind: 'Skill assessment' }))];
  if (section === 'weekly-report' && data?.sources) return Object.entries(data.sources).flatMap(([kind, items]) => (Array.isArray(items) ? items : []).map((x: any) => ({ ...x, recordKind: kind })));
  if (Array.isArray(data)) return data;
  return data && typeof data === 'object' ? [data] : [];
}
function titleOf(record: RecordValue) {
  return record.title || record.assessment?.title || record.assignment?.title || record.subject?.name || record.skill || record.recordKind || record.firstName && `${record.firstName} ${record.lastName || ''}`.trim() || 'School record';
}
const shownKeys = ['studentNumber', 'className', 'academicYear', 'relationship', 'recordKind', 'date', 'status', 'type', 'dueAt', 'startsAt', 'endsAt', 'room', 'score', 'scorePercent', 'level', 'feedback', 'comment', 'body', 'instructions', 'description', 'contentText', 'fileUrl', 'readAt', 'publishedAt', 'submittedAt', 'weekStart', 'weekEnd', 'summary', 'averageRawScore', 'attendanceRecorded', 'attendancePresent', 'gradesRecorded'];
function fieldValue(key: string, value: any): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'object') return value.name || value.displayName || value.className || value.title || '';
  if (['dueAt', 'readAt', 'publishedAt', 'submittedAt', 'date', 'weekStart', 'weekEnd'].includes(key)) {
    const date = new Date(value); if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', ...(key.includes('At') ? { timeStyle: 'short' as const } : {}) }).format(date);
  }
  return String(value);
}
function recordFields(record: RecordValue): [string, string][] {
  const result: [string, string][] = [];
  for (const key of shownKeys) {
    if (!(key in record)) continue;
    const value = fieldValue(key, record[key]);
    if (value) result.push([key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()), value]);
  }
  if (record.subject?.name) result.unshift(['Subject', record.subject.name]);
  if (record.teacher?.user?.displayName) result.push(['Teacher', record.teacher.user.displayName]);
  if (record.school?.name) result.push(['School', record.school.name]);
  if (record.enrollment?.className) result.push(['Class', record.enrollment.className]);
  if (record.guardians?.length) result.push(['Guardians', record.guardians.map((x: any) => x.name).join(', ')]);
  return result.slice(0, 8);
}

export function StudentSectionPage({ section, activeKey }: { section: (typeof studentSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(activeKey !== 'ai-assistant');
  const [error, setError] = useState('');
  const endpoint = useMemo(() => routeBySection[activeKey], [activeKey]);

  useEffect(() => {
    if (!endpoint) return;
    let mounted = true;
    apiFetch(endpoint).then((result) => { if (mounted) setData(result); }).catch((reason) => {
      if (!mounted) return;
      if (reason instanceof ApiError && reason.status === 401) { router.replace('/login'); return; }
      setError(reason instanceof Error ? reason.message : 'Could not load school records.');
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [endpoint, router]);

  const records = asRecords(activeKey, data);
  async function logout() { try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* Session may have expired. */ } router.replace('/login'); }

  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <nav className="nav-list" aria-label="Student navigation">
        <p className="nav-heading">LEARNING</p>
        {links.slice(0, 9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? 'nav-link active' : 'nav-link'} aria-current={key === activeKey ? 'page' : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
        <p className="nav-heading space-top">YOUR ACCOUNT</p>
        {links.slice(9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? 'nav-link active' : 'nav-link'} aria-current={key === activeKey ? 'page' : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
      </nav>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><Link href="/">Student portal</Link><span>/</span>{section.title}</div><div className="top-actions"><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span></button><button className="logout-button" type="button" onClick={logout} aria-label="Sign out"><LogOut size={16}/><span>Sign out</span></button></div></header>
      <section className="greeting-block"><p className="date-label">caresync student module</p><h1>{section.title}</h1><p className="greeting-copy">{section.description}</p></section>
      {error && <section className="notice-banner"><span className="notice-icon"><BookOpen size={18}/></span><div><strong>School data could not load</strong><p>{error}</p></div></section>}
      {activeKey === 'ai-assistant' ? <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>The school has not enabled an AI learning service yet. Ask your teacher for help with approved lesson materials.</p></section> : loading ? <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>Loading {section.title.toLowerCase()} from your school records…</p></section> : records.length ? <section className="record-grid" aria-live="polite">{records.map((record, i) => <article className="data-record" key={record.id || `${titleOf(record)}-${i}`}><h2>{titleOf(record)}</h2><div className="data-fields">{recordFields(record).map(([label, value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}</div></article>)}</section> : <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>{section.empty}</p></section>}
    </main>
  </div>;
}

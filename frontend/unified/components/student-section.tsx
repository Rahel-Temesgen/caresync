'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bell, BookOpen, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Moon, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from './theme-provider';
import { apiFetch, ApiError, downloadFile } from '../lib/api';
import type { studentSections } from '../lib/student-sections';
import { useLanguage, LanguageSelector } from './language-provider';
import { AttendanceCalendar } from './attendance-calendar';
import { WeeklySchedule } from './weekly-schedule';

type SectionKey = keyof typeof studentSections;
const links: { href: string; label: string; icon: typeof LayoutDashboard; key?: SectionKey }[] = [
  { href: '/student', label: 'Overview', icon: LayoutDashboard },
  { href: '/student/learning-materials', label: 'Learning materials', icon: BookOpen, key: 'learning-materials' },
  { href: '/student/assignments', label: 'Homework & classwork', icon: ClipboardList, key: 'assignments' },
  { href: '/student/timetable', label: 'Timetable', icon: CalendarDays, key: 'timetable' },
  { href: '/student/announcements', label: 'Announcements', icon: Bell, key: 'announcements' },
  { href: '/student/attendance', label: 'Attendance', icon: CheckCircle2, key: 'attendance' },
  { href: '/student/progress', label: 'Academic progress', icon: TrendingUp, key: 'progress' },
  { href: '/student/ai-assistant', label: 'AI learning assistant', icon: BookOpen, key: 'ai-assistant' },
  { href: '/student/weekly-report', label: 'Weekly learning report', icon: TrendingUp, key: 'weekly-report' },
  { href: '/student/profile', label: 'My profile', icon: GraduationCap, key: 'profile' },
  { href: '/student/notifications', label: 'Notifications', icon: Bell, key: 'notifications' },
];
const routeBySection: Partial<Record<SectionKey, string>> = {
  'learning-materials': '/student/me/materials', assignments: '/student/me/assignments', timetable: '/student/me/timetable',
  announcements: '/student/me/announcements', attendance: '/student/me/attendance', progress: '/student/me/progress',
  profile: '/student/me', notifications: '/student/me/notifications', 'weekly-report': '/student/me/weekly-report',
};

type RecordValue = Record<string, unknown>;
function asRecord(value: unknown): RecordValue { return value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {}; }
function asRecordList(value: unknown): RecordValue[] { return Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item)) : []; }
function textOf(value: unknown): string { return value === null || value === undefined ? '' : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : ''; }
function materialTeacher(record: RecordValue) { return textOf(asRecord(asRecord(asRecord(record.teachingAssignment).teacher).user).displayName); }
function asRecords(section: SectionKey, data: unknown): RecordValue[] {
  const record = asRecord(data);
  if (section === 'progress' && data && typeof data === 'object' && !Array.isArray(data)) return [...asRecordList(record.grades).map((item) => ({ ...item, recordKind: 'Grade' })), ...asRecordList(record.skills).map((item) => ({ ...item, recordKind: 'Skill assessment' }))];
  const sources = asRecord(record.sources);
  if (section === 'weekly-report' && Object.keys(sources).length) return Object.entries(sources).flatMap(([kind, items]) => asRecordList(items).map((item) => ({ ...item, recordKind: kind })));
  if (Array.isArray(data)) return asRecordList(data);
  return data && typeof data === 'object' ? [record] : [];
}
function titleOf(record: RecordValue): string {
  const assessment = asRecord(record.assessment); const assignment = asRecord(record.assignment); const subject = asRecord(record.subject);
  return textOf(record.title) || textOf(assessment.title) || textOf(assignment.title) || textOf(subject.name) || textOf(record.skill) || textOf(record.recordKind) || `${textOf(record.firstName)} ${textOf(record.lastName)}`.trim() || 'School record';
}
const shownKeys = ['studentNumber', 'className', 'academicYear', 'relationship', 'recordKind', 'date', 'status', 'type', 'dueAt', 'startsAt', 'endsAt', 'room', 'score', 'scorePercent', 'level', 'feedback', 'comment', 'body', 'instructions', 'description', 'contentText', 'fileUrl', 'readAt', 'publishedAt', 'submittedAt', 'weekStart', 'weekEnd', 'summary', 'averageRawScore', 'attendanceRecorded', 'attendancePresent', 'gradesRecorded'];
function fieldValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'object') { const row = asRecord(value); return textOf(row.name) || textOf(row.displayName) || textOf(row.className) || textOf(row.title); }
  if (['dueAt', 'readAt', 'publishedAt', 'submittedAt', 'date', 'weekStart', 'weekEnd'].includes(key)) {
    const date = new Date(String(value)); if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', ...(key.includes('At') ? { timeStyle: 'short' as const } : {}) }).format(date);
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
  const subject = asRecord(record.subject); const teacher = asRecord(record.teacher); const school = asRecord(record.school); const enrollment = asRecord(record.enrollment);
  if (textOf(subject.name)) result.unshift(['Subject', textOf(subject.name)]);
  if (textOf(asRecord(teacher.user).displayName)) result.push(['Teacher', textOf(asRecord(teacher.user).displayName)]);
  if (textOf(school.name)) result.push(['School', textOf(school.name)]);
  if (textOf(enrollment.className)) result.push(['Class', textOf(enrollment.className)]);
  const guardians = asRecordList(record.guardians).map((guardian) => textOf(guardian.name)).filter(Boolean);
  if (guardians.length) result.push(['Guardians', guardians.join(', ')]);
  return result.slice(0, 8);
}

export function StudentSectionPage({ section, activeKey }: { section: (typeof studentSections)[SectionKey]; activeKey: SectionKey }) {
  const { theme, toggleTheme } = useTheme();
  const { t, language } = useLanguage();
  const router = useRouter();
  const [data, setData] = useState<unknown>(null);
  const [loading, setLoading] = useState(activeKey !== 'ai-assistant');
  const [error, setError] = useState('');
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState('');
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');
  const endpoint = useMemo(() => routeBySection[activeKey], [activeKey]);

  useEffect(() => {
    if (!endpoint) return;
    let mounted = true;
    apiFetch<unknown>(endpoint).then((result) => { if (mounted) setData(result); }).catch((reason) => {
      if (!mounted) return;
      if (reason instanceof ApiError && reason.status === 401) { router.replace('/login/student'); return; }
      setError(reason instanceof Error ? reason.message : 'Could not load school records.');
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [endpoint, router]);

  const records = asRecords(activeKey, data);
  async function askAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAssistantBusy(true); setError(''); setAssistantAnswer('');
    try { const result = await apiFetch<{ answer: string }>('/student/me/assistant', { method: 'POST', body: JSON.stringify({ question: assistantQuestion.trim() }) }); setAssistantAnswer(result.answer); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'The learning assistant is unavailable.'); }
    finally { setAssistantBusy(false); }
  }
  async function downloadMaterial(record: RecordValue) {
    const path = textOf(record.fileUrl);
    if (!path) { setError('This material has no file attached yet.'); return; }
    setDownloadingId(textOf(record.id)); setError('');
    try {
      if (/^https?:\/\//i.test(path)) { window.open(path, '_blank', 'noopener,noreferrer'); return; }
      const subject = asRecord(record.subject);
      const extension = path.match(/\.[a-z0-9]{2,5}$/i)?.[0] ?? '';
      await downloadFile(path, `${textOf(subject.name) || titleOf(record)}${extension}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not download this material.'); }
    finally { setDownloadingId(''); }
  }
  async function logout() { try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* Session may have expired. */ } router.replace('/login/student'); }

  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/student"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <nav className="nav-list" aria-label="Student navigation">
        <p className="nav-heading">LEARNING</p>
        {links.slice(0, 9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? 'nav-link active' : 'nav-link'} aria-current={key === activeKey ? 'page' : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
        <p className="nav-heading space-top">YOUR ACCOUNT</p>
        {links.slice(9).map(({ href, label, icon: Icon, key }) => <Link href={href} className={key === activeKey ? 'nav-link active' : 'nav-link'} aria-current={key === activeKey ? 'page' : undefined} key={href}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}
      </nav>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><Link href="/student">{t('Student')} portal</Link><span>/</span>{t(section.title)}</div><div className="top-actions"><LanguageSelector /><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}<span>{t(theme === 'light' ? 'Dark mode' : 'Light mode')}</span></button><button className="logout-button" type="button" onClick={logout} aria-label={t('Sign out')}><LogOut size={16}/><span>{t('Sign out')}</span></button></div></header>
      <section className="greeting-block"><p className="date-label">caresync student module</p><h1>{t(section.title)}</h1><p className="greeting-copy">{t(section.description)}</p></section>
      {error && <section className="notice-banner"><span className="notice-icon"><BookOpen size={18}/></span><div><strong>School data could not load</strong><p>{error}</p></div></section>}
      {activeKey === 'ai-assistant' ? <section className="content-panel ai-assistant-panel"><p>Ask about a lesson in your assigned class. Answers use school learning materials and require AI settings in the backend.</p><form className="role-action-form" onSubmit={askAssistant}><label htmlFor="assistant-question">Your question</label><textarea id="assistant-question" required minLength={2} maxLength={2000} value={assistantQuestion} onChange={(event) => setAssistantQuestion(event.target.value)} /><button className="auth-submit" type="submit" disabled={assistantBusy}>{assistantBusy ? 'Preparing an answer…' : 'Ask about my lessons'}</button></form>{assistantAnswer && <article className="data-record" aria-live="polite"><h2>Answer from your learning materials</h2><p className="assistant-answer">{assistantAnswer}</p></article>}</section> : loading ? <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>Loading {t(section.title).toLowerCase()} from your school records…</p></section> : activeKey === 'attendance' ? <AttendanceCalendar records={records} language={language}/> : activeKey === 'timetable' ? <WeeklySchedule records={records} language={language}/> : records.length ? <section className="record-grid" aria-live="polite">{records.map((record, i) => <article className="data-record" key={String(record.id || `${titleOf(record)}-${i}`)}><h2>{titleOf(record)}</h2>{activeKey === 'learning-materials' && <p className="material-subject">{textOf(asRecord(record.subject).name)}{textOf(asRecord(asRecord(record.teachingAssignment).academicYear).name) ? ` · ${textOf(asRecord(asRecord(record.teachingAssignment).academicYear).name)}` : ''}{materialTeacher(record) ? ` · ${materialTeacher(record)}` : ''}</p>}<div className="data-fields">{recordFields(record).filter(([label]) => label !== 'File Url').map(([label, value]) => <p key={label}><span>{label}</span><strong>{value}</strong></p>)}</div>{activeKey === 'learning-materials' && <button className="auth-submit material-download" type="button" disabled={downloadingId === textOf(record.id)} onClick={() => void downloadMaterial(record)}>{downloadingId === textOf(record.id) ? 'Preparing download…' : 'Download learning material'}</button>}</article>)}</section> : <section className="content-panel section-empty"><span className="empty-state-icon"><BookOpen size={19}/></span><p>{t(section.empty)}</p></section>}
    </main>
  </div>;
}

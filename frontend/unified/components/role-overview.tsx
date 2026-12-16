'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError, type PortalRole } from '../lib/api';
import { ThemeToggle } from './theme-toggle';
import { useLanguage } from './language-provider';

type Row = Record<string, unknown>;
const links: Record<Exclude<PortalRole, 'STUDENT'>, { href: string; label: string }[]> = {
  PARENT: [{ href: '/children', label: 'My children' }, { href: '/attendance', label: 'Attendance' }, { href: '/homework', label: 'Homework & assignments' }, { href: '/recommendations', label: 'Recommendations' }, { href: '/arrival-departure', label: 'Arrival & departure' }, { href: '/behavior-reports', label: 'Behavior reports' }, { href: '/fees', label: 'Fees' }, { href: '/star-of-week', label: 'Star of the Week' }, { href: '/weekly-report', label: 'Weekly report' }, { href: '/conversations', label: 'Teacher messages' }, { href: '/feedback', label: 'Feedback to school' }],
  TEACHER: [{ href: '/classes', label: 'My classes' }, { href: '/timetable', label: 'Timetable' }, { href: '/assignments', label: 'Homework & classwork' }, { href: '/materials', label: 'Learning materials' }, { href: '/attendance', label: 'Attendance' }, { href: '/assessments', label: 'Grades & assessments' }, { href: '/announcements', label: 'Announcements' }, { href: '/feedback', label: 'Feedback & recommendations' }, { href: '/reports', label: 'Reports' }, { href: '/activities', label: 'Extracurriculars' }],
  ADMIN: [{ href: '/students', label: 'Students' }, { href: '/parents', label: 'Parents' }, { href: '/teachers', label: 'Teachers' }, { href: '/administrators', label: 'Administrators' }, { href: '/classes', label: 'Classes & sections' }, { href: '/academic-years', label: 'Academic years' }, { href: '/subjects', label: 'Subjects' }, { href: '/accounts', label: 'Student accounts' }, { href: '/announcements', label: 'School announcements' }, { href: '/school-structure', label: 'School structure' }, { href: '/reports', label: 'School reports' }, { href: '/parent-feedback', label: 'Parent feedback' }, { href: '/teacher-attendance', label: 'Teacher attendance' }, { href: '/teacher-activities', label: 'Teacher activity' }, { href: '/student-activities', label: 'Extracurriculars' }, { href: '/fees', label: 'Fees & payments' }],
};
function recordList(value: unknown): Row[] { return Array.isArray(value) ? value.filter((entry): entry is Row => Boolean(entry) && typeof entry === 'object') : []; }
function count(value: unknown) { return typeof value === 'number' ? value : 0; }
function label(role: PortalRole) { return role[0] + role.slice(1).toLowerCase(); }

export function RoleOverview({ role }: { role: Exclude<PortalRole, 'STUDENT'> }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [data, setData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const fetchData = async () => {
      try {
        let result: Record<string, unknown>;
        if (role === 'PARENT') {
          const children = recordList(await apiFetch('/parent/me/children'));
          const dashboard = children[0]?.id ? await apiFetch(`/parent/me/children/${String(children[0].id)}/dashboard`) as Record<string, unknown> : {};
          result = { children, dashboard };
        } else if (role === 'TEACHER') {
          const [classes, timetable, assignments, reports] = await Promise.all([apiFetch('/teacher/me/classes'), apiFetch('/teacher/me/timetable'), apiFetch('/teacher/me/assignments'), apiFetch('/teacher/me/reports')]);
          result = { classes, timetable, assignments, reports };
        } else {
          const [reports, structure] = await Promise.all([apiFetch('/admin/reports'), apiFetch('/admin/school-structure')]);
          result = { ...(reports as Record<string, unknown>), structure };
        }
        if (live) setData(result);
      } catch (reason) {
        if (!live) return;
        if (reason instanceof ApiError && reason.status === 401) { router.replace(`/login/${role.toLowerCase()}`); return; }
        setError(reason instanceof Error ? reason.message : 'Could not load school records.');
      } finally { if (live) setLoading(false); }
    };
    void fetchData();
    return () => { live = false; };
  }, [role, router]);
  async function logout() { try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* The session may already have expired. */ } router.replace(`/login/${role.toLowerCase()}`); }

  const adminCounts = data.counts && typeof data.counts === 'object' ? data.counts as Row : {};
  const children = recordList(data.children);
  const classes = recordList(data.classes);
  const timetable = recordList(data.timetable);
  const assignments = recordList(data.assignments);
  const cards = role === 'PARENT' ? [
    ['Linked children', children.length], ['Attendance records', recordList((data.dashboard as Row | undefined)?.attendance).length], ['Assignments', recordList((data.dashboard as Row | undefined)?.assignments).length], ['Recommendations', recordList((data.dashboard as Row | undefined)?.recommendations).length],
  ] : role === 'TEACHER' ? [
    ['Assigned classes', classes.length], ['Scheduled lessons', timetable.length], ['Assignments', assignments.length], ['Students needing support', (data.reports as Row | undefined)?.studentsNeedingAttention ?? '—'],
  ] : [
    ['Students', adminCounts.students ?? '—'], ['Parents', adminCounts.parents ?? '—'], ['Teachers', adminCounts.teachers ?? '—'], ['Active enrollments', adminCounts.activeEnrollments ?? '—'],
  ];

  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href={`/${role.toLowerCase()}`}><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">{t(label(role)).toUpperCase()} PORTAL</p><nav className="nav-list" aria-label={`${role.toLowerCase()} navigation`}><Link href={`/${role.toLowerCase()}`} className="nav-link active" aria-current="page">{t('Overview')}</Link>{links[role].map((item) => <Link key={item.href} href={`/${role.toLowerCase()}${item.href}`} className="nav-link">{t(item.label)}</Link>)}</nav></aside>
    <main className="main-content"><header className="topbar"><div className="breadcrumb">{t(label(role))} portal <span>/</span> {t('Overview')}</div><div className="top-actions"><ThemeToggle /><button className="logout-button" type="button" onClick={logout}>{t('Sign out')}</button></div></header><section className="greeting-block"><p className="date-label">CareSync {t(label(role)).toLowerCase()} workspace</p><h1>{t(role === 'PARENT' ? 'Your family overview' : role === 'TEACHER' ? 'Your teaching overview' : 'School overview')}</h1><p className="greeting-copy">{role === 'PARENT' ? 'Updates and records for the children linked to your account.' : role === 'TEACHER' ? 'Classes, schedules, and learning records assigned to you.' : 'School accounts and academic information from the shared database.'}</p></section>
      {error && <p className="record-error" role="alert">{error}</p>}{loading ? <section className="content-panel section-empty" aria-live="polite"><p>{t('Loading your school overview…')}</p></section> : <section className="summary-grid" aria-label={`${label(role)} overview`}>{cards.map(([title, value], index) => <article className="summary-card" key={String(title ?? index)}><div className="card-top"><span>{t(String(title))}</span></div><strong>{String(value)}</strong></article>)}</section>}
      {role === 'PARENT' && <section className="content-panel role-overview-list"><div className="panel-heading"><div><h2>Children linked to your account</h2><p>Records shared by the school</p></div></div>{children.length ? children.map((child) => <p key={String(child.id)}><strong>{String(child.firstName ?? '')} {String(child.lastName ?? '')}</strong> · {String((child.enrollment as Row | undefined)?.className ?? 'Class not assigned')}</p>) : <p>No children are linked yet. Contact your school administrator.</p>}</section>}
      {role === 'TEACHER' && <section className="content-panel role-overview-list"><div className="panel-heading"><div><h2>Today’s teaching schedule</h2><p>Assigned timetable entries</p></div></div>{timetable.slice(0, 8).map((item, index) => <p key={String(item.id ?? index)}>{String(item.startsAt ?? '')}–{String(item.endsAt ?? '')} · {String((item.teachingAssignment as Row | undefined)?.subject && ((item.teachingAssignment as Row).subject as Row).name || item.subject || item.className || 'Scheduled class')}</p>)}{!timetable.length && <p>No timetable entries are recorded yet.</p>}</section>}
      {role === 'ADMIN' && <section className="content-panel role-overview-list"><div className="panel-heading"><div><h2>School structure</h2><p>Current classes and subjects</p></div></div>{(() => { const structure = data.structure as Row | undefined; const structureClasses = recordList(structure?.classes); const subjects = recordList(structure?.subjects); return <p>{structureClasses.length} classes · {subjects.length} subjects configured</p>; })()}</section>}
    </main></div>;
}

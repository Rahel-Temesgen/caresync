'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError, type PortalRole } from '../lib/api';
import { ThemeToggle } from './theme-toggle';
import { useLanguage } from './language-provider';
import { AttendanceCalendar } from './attendance-calendar';
import { WeeklySchedule } from './weekly-schedule';

type Row = Record<string, unknown>;
type ParentKey = 'children' | 'attendance' | 'homework' | 'recommendations' | 'arrival-departure' | 'behavior-reports' | 'notifications' | 'profile' | 'fees' | 'star-of-week' | 'weekly-report' | 'conversations' | 'feedback';
type TeacherKey = 'classes' | 'timetable' | 'assignments' | 'materials' | 'attendance' | 'assessments' | 'announcements' | 'feedback' | 'reports' | 'notifications' | 'profile' | 'activities';

const parentLinks: { key: ParentKey; label: string }[] = [
  { key: 'children', label: 'My children' }, { key: 'attendance', label: 'Attendance' }, { key: 'homework', label: 'Homework & assignments' },
  { key: 'recommendations', label: 'Recommendations' }, { key: 'arrival-departure', label: 'Arrival & departure' }, { key: 'behavior-reports', label: 'Behavior reports' },
  { key: 'fees', label: 'Fees' }, { key: 'star-of-week', label: 'Star of the Week' }, { key: 'weekly-report', label: 'Weekly report' },
  { key: 'conversations', label: 'Teacher messages' }, { key: 'notifications', label: 'Notifications' }, { key: 'profile', label: 'Profile' },
  { key: 'feedback', label: 'Feedback to school' },
];
const teacherNavLinks: { key: TeacherKey; label: string }[] = [
  { key: 'classes', label: 'My classes' }, { key: 'timetable', label: 'Timetable' }, { key: 'assignments', label: 'Homework & classwork' },
  { key: 'materials', label: 'Learning materials' }, { key: 'attendance', label: 'Attendance' }, { key: 'assessments', label: 'Grades & assessments' },
  { key: 'announcements', label: 'Announcements' }, { key: 'feedback', label: 'Feedback & recommendations' }, { key: 'reports', label: 'Reports' },
  { key: 'notifications', label: 'Notifications' }, { key: 'profile', label: 'Profile' }, { key: 'activities', label: 'Extracurriculars' },
];
const parentEndpoint: Record<ParentKey, (id: string) => string> = {
  children: () => '/parent/me/children', attendance: (id) => `/parent/me/children/${id}/attendance`, homework: (id) => `/parent/me/children/${id}/assignments`,
  recommendations: (id) => `/parent/me/children/${id}/recommendations`, 'arrival-departure': (id) => `/parent/me/children/${id}/arrival-departure`,
  'behavior-reports': (id) => `/parent/me/children/${id}/behavior-reports`, fees: (id) => `/parent/me/children/${id}/fees`, 'star-of-week': (id) => `/parent/me/children/${id}/star-of-week`,
  'weekly-report': (id) => `/parent/me/children/${id}/weekly-report`, conversations: () => '/parent/me/conversations', feedback: () => '/parent/me/feedback', notifications: () => '/parent/me/notifications', profile: () => '/auth/me',
};
const teacherEndpoint: Record<TeacherKey, string> = {
  classes: '/teacher/me/classes', timetable: '/teacher/me/timetable', assignments: '/teacher/me/assignments', materials: '/teacher/me/materials',
  attendance: '/teacher/me/attendance', assessments: '/teacher/me/assessments', announcements: '/teacher/me/announcements', feedback: '/teacher/me/conversations', activities: '/teacher/me/activities',
  reports: '/teacher/me/reports', notifications: '/auth/me', profile: '/auth/me',
};

function rowsOf(value: unknown): Row[] {
  if (Array.isArray(value)) return value.filter((item): item is Row => Boolean(item) && typeof item === 'object');
  if (value && typeof value === 'object') return [value as Row];
  return [];
}
function valueText(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.length ? `${value.length} item${value.length === 1 ? '' : 's'}` : 'None';
  if (typeof value === 'object') {
    const record = value as Row;
    return String(record.displayName ?? record.name ?? record.title ?? record.className ?? record.status ?? 'Available');
  }
  return '—';
}
function rowTitle(row: Row) { return valueText(row.title ?? row.name ?? row.studentName ?? row.type ?? row.kind ?? row.id); }
function rowDetails(row: Row) {
  return Object.entries(row).filter(([key, value]) => !['id', 'passwordHash', 'tokenHash'].includes(key) && value !== null && value !== undefined && typeof value !== 'object').slice(0, 6);
}

export function RoleDataSection({ role, activeKey, title, description, empty }: {
  role: 'PARENT' | 'TEACHER'; activeKey: ParentKey | TeacherKey; title: string; description: string; empty: string;
}) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const links = role === 'PARENT' ? parentLinks : teacherNavLinks;
  const [children, setChildren] = useState<Row[]>([]);
  const [selectedChild, setSelectedChild] = useState('');
  const [data, setData] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');
  const [teachers, setTeachers] = useState<Row[]>([]);
  const [teacherLinks, setTeacherLinks] = useState<Row[]>([]);
  const [teacherStudents, setTeacherStudents] = useState<Row[]>([]);
  const [classRoster, setClassRoster] = useState<Row[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [classAttendanceDate, setClassAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceMonth, setAttendanceMonth] = useState(new Date().toISOString().slice(0, 7));
  const [classAttendanceHistory, setClassAttendanceHistory] = useState<Row[]>([]);
  const [aiDraft, setAiDraft] = useState('');
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [firstMessage, setFirstMessage] = useState('');
  const [conversationId, setConversationId] = useState('');
  const [messages, setMessages] = useState<unknown>(null);
  const childId = role === 'PARENT' && activeKey !== 'children' && activeKey !== 'notifications' && activeKey !== 'profile' ? selectedChild : '';
  const endpoint = useMemo(() => role === 'PARENT' ? parentEndpoint[activeKey as ParentKey](childId) : teacherEndpoint[activeKey as TeacherKey], [role, activeKey, childId]);

  const loadChildren = useCallback(async () => {
    if (role !== 'PARENT') return;
    try {
      const result = await apiFetch<unknown>('/parent/me/children');
      const values = rowsOf(result);
      setChildren(values);
      setSelectedChild((current) => current || String(values[0]?.id ?? ''));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load linked children.'); }
  }, [role]);

  useEffect(() => { void loadChildren(); }, [loadChildren]);
  useEffect(() => {
    if (role !== 'PARENT' || !selectedChild || !['feedback', 'conversations'].includes(activeKey)) { setTeachers([]); return; }
    let live = true;
    apiFetch<unknown>(`/parent/me/children/${selectedChild}/teachers`).then((result) => { if (live) setTeachers(rowsOf(result)); }).catch(() => { if (live) setTeachers([]); });
    return () => { live = false; };
  }, [activeKey, role, selectedChild]);
  useEffect(() => {
    if (role !== 'TEACHER' || !['assignments', 'materials', 'attendance', 'assessments', 'announcements', 'activities', 'feedback', 'reports'].includes(activeKey)) { setTeacherLinks([]); setTeacherStudents([]); return; }
    let live = true;
    apiFetch<unknown>('/teacher/me/teaching-assignments').then(async (result) => {
      const links = rowsOf(result);
      if (live) setTeacherLinks(links);
      if (activeKey === 'activities' || activeKey === 'feedback' || activeKey === 'reports' || activeKey === 'attendance') {
        const classIds = [...new Set(links.map((link) => String((link.classSection as Row | undefined)?.id ?? '')).filter(Boolean))];
        setSelectedClassId((current) => current || classIds[0] || '');
        const enrolled = await Promise.all(classIds.map((id) => apiFetch<unknown>(`/teacher/me/classes/${id}/students`)));
        const studentRows = enrolled.flatMap((items) => rowsOf(items).map((item) => item.student).filter((student): student is Row => Boolean(student) && typeof student === 'object'));
        if (live) setTeacherStudents([...new Map(studentRows.map((student) => [String(student.id), student])).values()]);
      }
    }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Could not load your assigned classes.'); });
    return () => { live = false; };
  }, [activeKey, role]);
  useEffect(() => {
    if (role !== 'TEACHER' || activeKey !== 'attendance' || !selectedClassId) { setClassAttendanceHistory([]); return; }
    const [year, month] = attendanceMonth.split('-').map(Number);
    const from = `${attendanceMonth}-01`;
    const to = `${attendanceMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
    let live = true;
    apiFetch<unknown>(`/teacher/me/classes/${selectedClassId}/attendance-calendar?from=${from}&to=${to}`).then((result) => {
      if (live) setClassAttendanceHistory(rowsOf(result));
    }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Could not load attendance calendar.'); });
    return () => { live = false; };
  }, [activeKey, attendanceMonth, role, selectedClassId]);
  useEffect(() => {
    if (role !== 'TEACHER' || activeKey !== 'attendance' || !selectedClassId || !classAttendanceDate) { setClassRoster([]); return; }
    let live = true;
    Promise.all([
      apiFetch<unknown>(`/teacher/me/classes/${selectedClassId}/students`),
      apiFetch<unknown>(`/teacher/me/classes/${selectedClassId}/attendance?date=${classAttendanceDate}`),
    ]).then(([enrollmentResult, attendanceResult]) => {
      const attendanceByStudent = new Map(rowsOf(attendanceResult).map((record) => [String(record.studentId), String(record.status ?? 'PRESENT')]));
      const roster = rowsOf(enrollmentResult).map((item) => item.student).filter((student): student is Row => Boolean(student) && typeof student === 'object').map((student) => ({ ...student, status: attendanceByStudent.get(String(student.id)) ?? 'PRESENT' }));
      if (live) setClassRoster(roster);
    }).catch((reason) => { if (live) setError(reason instanceof Error ? reason.message : 'Could not load the class attendance roster.'); });
    return () => { live = false; };
  }, [activeKey, classAttendanceDate, role, selectedClassId]);
  useEffect(() => {
    if (role === 'PARENT' && childId === '' && !['children', 'conversations', 'notifications', 'profile', 'feedback'].includes(activeKey)) { setLoading(false); setData(null); return; }
    let live = true;
    setLoading(true); setError(''); setMessage('');
    apiFetch<unknown>(endpoint).then((result) => { if (live) setData(result); }).catch((reason) => {
      if (!live) return;
      if (reason instanceof ApiError && reason.status === 401) { router.replace(`/login/${role.toLowerCase()}`); return; }
      setError(reason instanceof Error ? reason.message : 'Could not load school records.');
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [activeKey, childId, endpoint, role, router]);

  async function updateRecommendation(id: string) {
    setBusyId(id); setError(''); setMessage('');
    try { await apiFetch(`/parent/me/recommendations/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'COMPLETED' }) }); setMessage('Recommendation marked complete.'); const refreshed = await apiFetch<unknown>(endpoint); setData(refreshed); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update this recommendation.'); }
    finally { setBusyId(''); }
  }
  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selectedChild) return;
    setBusyId('feedback'); setError(''); setMessage('');
    try { await apiFetch('/parent/me/feedback', { method: 'POST', body: JSON.stringify({ studentId: selectedChild, ...(teacherId ? { teacherId } : {}), subject: feedbackSubject.trim(), message: feedbackMessage.trim() }) }); setFeedbackSubject(''); setFeedbackMessage(''); setTeacherId(''); setMessage('Feedback sent to the school.'); setData(await apiFetch(endpoint)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send feedback.'); }
    finally { setBusyId(''); }
  }
  async function startConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selectedChild || !teacherId) return;
    setBusyId('conversation'); setError(''); setMessage('');
    try { await apiFetch('/parent/me/conversations', { method: 'POST', body: JSON.stringify({ studentId: selectedChild, teacherId, message: firstMessage.trim() }) }); setFirstMessage(''); setTeacherId(''); setMessage('Conversation started.'); setData(await apiFetch(endpoint)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not start a conversation.'); }
    finally { setBusyId(''); }
  }
  async function openConversation(id: string) {
    setConversationId(id); setError('');
    try { setMessages(await apiFetch(`/parent/me/conversations/${id}/messages`)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load messages.'); }
  }
  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const body = new FormData(form).get('reply');
    if (!conversationId || typeof body !== 'string' || !body.trim()) return;
    setBusyId('reply'); setError('');
    try { await apiFetch(`/parent/me/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify({ body: body.trim() }) }); form.reset(); setMessages(await apiFetch(`/parent/me/conversations/${conversationId}/messages`)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send this message.'); }
    finally { setBusyId(''); }
  }
  async function submitTeacherAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const input = new FormData(form); const value = (name: string) => String(input.get(name) ?? '');
    let path = ''; let body: Row = {};
    if (activeKey === 'attendance') { path = '/teacher/me/attendance'; body = { date: value('date'), status: value('status'), note: value('note') || undefined }; }
    if (activeKey === 'activities') { path = '/teacher/me/activities'; body = { studentId: value('studentId'), title: value('title'), category: value('category'), occurredAt: value('occurredAt'), note: value('note') || undefined }; }
    if (activeKey === 'assignments') { path = '/teacher/me/assignments'; body = { teachingAssignmentId: value('teachingAssignmentId'), title: value('title'), instructions: value('instructions'), type: value('type'), dueAt: value('dueAt') || undefined }; }
    if (activeKey === 'materials') { path = '/teacher/me/materials'; }
    if (activeKey === 'assessments') { path = '/teacher/me/assessments'; body = { teachingAssignmentId: value('teachingAssignmentId'), termId: value('termId'), title: value('title'), type: value('type'), maxScore: Number(value('maxScore')), assessedAt: value('assessedAt') }; }
    if (activeKey === 'announcements') { path = '/teacher/me/announcements'; body = { classSectionId: value('classSectionId'), title: value('title'), body: value('body') }; }
    if (activeKey === 'feedback') { path = '/teacher/me/ai-feedback'; body = { studentId: value('studentId'), focus: value('focus') || undefined }; }
    setBusyId('teacher-action'); setError(''); setMessage('');
    try {
      if (activeKey === 'materials') {
        await apiFetch(path, { method: 'POST', body: new FormData(form) });
        form.reset(); setData(await apiFetch(endpoint)); setMessage('Learning material uploaded and shared with the assigned class.');
        return;
      }
      const result = await apiFetch<{ text?: string }>(path, { method: 'POST', body: JSON.stringify(body) }); form.reset(); if (activeKey === 'feedback') setAiDraft(result.text ?? ''); else setData(await apiFetch(endpoint)); setMessage(activeKey === 'feedback' ? 'AI draft created. Review it before sharing.' : 'School record saved.');
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save this school record.'); }
    finally { setBusyId(''); }
  }
  async function submitTeacherRecord(event: FormEvent<HTMLFormElement>, path: string, build: (form: FormData) => Row) {
    event.preventDefault(); const form = event.currentTarget; setBusyId('teacher-action'); setError(''); setMessage('');
    try { await apiFetch(path, { method: 'POST', body: JSON.stringify(build(new FormData(form))) }); form.reset(); setData(await apiFetch(endpoint)); setMessage('School record saved.'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save this school record.'); }
    finally { setBusyId(''); }
  }
  async function submitClassAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formData = new FormData(event.currentTarget); const ids = formData.getAll('studentId').filter((value): value is string => typeof value === 'string');
    const items = ids.map((id) => ({ studentId: id, status: String(formData.get(`status_${id}`) ?? 'PRESENT') }));
    setBusyId('class-attendance'); setError(''); setMessage('');
    try {
      await apiFetch(`/teacher/me/classes/${selectedClassId}/attendance`, { method: 'POST', body: JSON.stringify({ date: String(formData.get('date') ?? ''), items }) });
      setMessage('Class attendance saved.');
      const [year, month] = attendanceMonth.split('-').map(Number); const from = `${attendanceMonth}-01`; const to = `${attendanceMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
      setClassAttendanceHistory(rowsOf(await apiFetch(`/teacher/me/classes/${selectedClassId}/attendance-calendar?from=${from}&to=${to}`)));
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save class attendance.'); }
    finally { setBusyId(''); }
  }
  async function logout() { try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* Session may have expired. */ } router.replace(`/login/${role.toLowerCase()}`); }
  const values = rowsOf(data);

  return <div className="app-shell">
    <aside className="sidebar"><Link className="brand" href={`/${role.toLowerCase()}`}><span className="brand-mark">C.</span><span>caresync</span></Link><p className="role-label">{role} PORTAL</p><nav className="nav-list" aria-label={`${role.toLowerCase()} navigation`}>
      {links.map((item) => <Link key={item.key} href={`/${role.toLowerCase()}/${item.key}`} className={item.key === activeKey ? 'nav-link active' : 'nav-link'} aria-current={item.key === activeKey ? 'page' : undefined}>{t(item.label)}</Link>)}
    </nav>
    </aside>
    <main className="main-content"><header className="topbar"><div className="breadcrumb"><Link href={`/${role.toLowerCase()}`}>{t(roleLabel(role))} portal</Link><span>/</span>{t(title)}</div><div className="top-actions"><ThemeToggle /><button className="logout-button" type="button" onClick={logout}>{t('Sign out')}</button></div></header>
      <section className="greeting-block"><p className="date-label">CareSync {t(roleLabel(role)).toLowerCase()} workspace</p><h1>{t(title)}</h1><p className="greeting-copy">{description}</p></section>
      {role === 'PARENT' && children.length > 0 && activeKey !== 'children' && <label className="child-selector">Child<select value={selectedChild} onChange={(event) => setSelectedChild(event.target.value)}>{children.map((child) => <option key={String(child.id)} value={String(child.id)}>{valueText(child.firstName)} {valueText(child.lastName)}</option>)}</select></label>}
      {role === 'PARENT' && activeKey === 'feedback' && <form className="role-action-form" onSubmit={submitFeedback}><label>About teacher (optional)<select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">School-wide feedback</option>{teachers.map((teacher) => <option key={String(teacher.id)} value={String(teacher.id)}>{valueText(teacher.displayName)} · {valueText(teacher.subject)}</option>)}</select></label><label>Subject<input required maxLength={160} value={feedbackSubject} onChange={(event) => setFeedbackSubject(event.target.value)} /></label><label>Comment<textarea required maxLength={5000} value={feedbackMessage} onChange={(event) => setFeedbackMessage(event.target.value)} /></label><button className="auth-submit" type="submit" disabled={busyId === 'feedback'}>{busyId === 'feedback' ? 'Sending…' : 'Send feedback'}</button></form>}
      {role === 'PARENT' && activeKey === 'conversations' && <><form className="role-action-form" onSubmit={startConversation}><label>Teacher<select required value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">Choose a teacher</option>{teachers.map((teacher) => <option key={String(teacher.id)} value={String(teacher.id)}>{valueText(teacher.displayName)} · {valueText(teacher.subject)}</option>)}</select></label><label>Message<textarea required maxLength={5000} value={firstMessage} onChange={(event) => setFirstMessage(event.target.value)} /></label><button className="auth-submit" type="submit" disabled={busyId === 'conversation' || !selectedChild}>{busyId === 'conversation' ? 'Starting…' : 'Start conversation'}</button></form><div className="role-conversations">{values.map((row) => { const id = typeof row.id === 'string' ? row.id : ''; return id ? <button type="button" key={id} onClick={() => void openConversation(id)}>{rowTitle(row)} · {valueText((row.teacher as Row | undefined)?.user && ((row.teacher as Row).user as Row).displayName)}</button> : null; })}</div>{conversationId && <><section className="role-message-list">{rowsOf(messages).map((item, index) => <article key={String(item.id ?? index)}><strong>{String((item.sender as Row | undefined)?.displayName ?? 'Message')}</strong><p>{String(item.body ?? '')}</p></article>)}</section><form className="role-action-form" onSubmit={sendMessage}><label>Reply<input name="reply" required maxLength={5000} /></label><button className="auth-submit" type="submit" disabled={busyId === 'reply'}>{busyId === 'reply' ? 'Sending…' : 'Send message'}</button></form></>}</>}
      {role === 'TEACHER' && activeKey === 'attendance' && <><form className="role-action-form" onSubmit={submitTeacherAction}><h2>My attendance</h2><label>Date<input type="date" name="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label><label>My attendance status<select name="status" defaultValue="PRESENT"><option value="PRESENT">Present</option><option value="LATE">Late</option><option value="ABSENT">Absent</option><option value="EXCUSED">Excused</option></select></label><label>Note (optional)<input name="note" maxLength={300} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Save attendance</button></form><form className="role-action-form" onSubmit={submitClassAttendance}><h2>Class attendance</h2><label>Assigned class<select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} required><option value="">Choose class</option>{[...new Map(teacherLinks.map((link) => { const section = link.classSection as Row | undefined; return [String(section?.id ?? ''), section]; })).values()].filter((section): section is Row => Boolean(section)).map((section) => <option key={String(section.id)} value={String(section.id)}>{valueText(section.name)}</option>)}</select></label><label>Date<input type="date" name="date" required value={classAttendanceDate} onChange={(event) => setClassAttendanceDate(event.target.value)} /></label>{classRoster.map((student) => <label className="attendance-student-row" key={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}<input type="hidden" name="studentId" value={String(student.id)} /><select key={`${String(student.id)}-${classAttendanceDate}`} name={`status_${String(student.id)}`} defaultValue={String(student.status ?? 'PRESENT')}><option value="PRESENT">Present</option><option value="LATE">Late</option><option value="ABSENT">Absent</option><option value="EXCUSED">Excused</option></select></label>)}<button className="auth-submit" type="submit" disabled={busyId === 'class-attendance' || !classRoster.length}>Save class roll call</button></form></>}
      {role === 'TEACHER' && activeKey === 'attendance' && <AttendanceCalendar records={classAttendanceHistory} selectedDate={classAttendanceDate} onSelectDate={(date) => { setClassAttendanceDate(date); setAttendanceMonth(date.slice(0, 7)); }} monthKey={attendanceMonth} onMonthChange={setAttendanceMonth} language={language}/>}
      {role === 'TEACHER' && activeKey === 'activities' && <form className="role-action-form" onSubmit={submitTeacherAction}><label>Student<select name="studentId" required><option value="">Choose student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Activity<input name="title" required maxLength={160} /></label><label>Category<input name="category" required maxLength={80} /></label><label>Date<input name="occurredAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label><label>Note<input name="note" maxLength={500} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Record activity</button></form>}
      {role === 'TEACHER' && activeKey === 'assignments' && <form className="role-action-form" onSubmit={submitTeacherAction}><label>Assigned class and subject<select name="teachingAssignmentId" required><option value="">Choose class</option>{teacherLinks.map((link) => <option key={String(link.id)} value={String(link.id)}>{valueText((link.classSection as Row | undefined)?.name)} · {valueText((link.subject as Row | undefined)?.name)}</option>)}</select></label><label>Title<input name="title" required maxLength={180} /></label><label>Instructions<textarea name="instructions" required maxLength={10000} /></label><label>Type<select name="type"><option value="HOMEWORK">Homework</option><option value="CLASSWORK">Classwork</option><option value="PROJECT">Project</option></select></label><label>Due date<input type="date" name="dueAt" /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Publish assignment</button></form>}
      {role === 'TEACHER' && activeKey === 'materials' && <form className="role-action-form" onSubmit={submitTeacherAction} encType="multipart/form-data"><label>Assigned class and subject<select name="teachingAssignmentId" required><option value="">Choose class</option>{teacherLinks.map((link) => <option key={String(link.id)} value={String(link.id)}>{valueText((link.classSection as Row | undefined)?.name)} · {valueText((link.subject as Row | undefined)?.name)} · {valueText((link.academicYear as Row | undefined)?.name)}</option>)}</select></label><label>Title<input name="title" required maxLength={180} /></label><label>Description<input name="description" maxLength={4000} /></label><label>Material type<select name="type"><option value="DOCUMENT">Document</option><option value="VIDEO">Video</option><option value="WORKSHEET">Worksheet</option></select></label><label>Choose a file (up to 25 MB)<input type="file" name="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp,.mp4,.webm" required /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>{busyId === 'teacher-action' ? 'Uploading…' : 'Upload and share'}</button></form>}
      {role === 'TEACHER' && activeKey === 'assessments' && <form className="role-action-form" onSubmit={submitTeacherAction}><label>Assigned class and subject<select name="teachingAssignmentId" required><option value="">Choose class</option>{teacherLinks.map((link) => <option key={String(link.id)} value={String(link.id)}>{valueText((link.classSection as Row | undefined)?.name)} · {valueText((link.subject as Row | undefined)?.name)}</option>)}</select></label><label>Term<select name="termId" required><option value="">Choose term</option>{[...new Map(teacherLinks.filter((link) => typeof link.termId === 'string').map((link) => [String(link.termId), link])).values()].map((link) => <option key={String(link.termId)} value={String(link.termId)}>{valueText((link.term as Row | undefined)?.name)} · {valueText((link.academicYear as Row | undefined)?.name)}</option>)}</select></label><label>Title<input name="title" required maxLength={180} /></label><label>Type<select name="type"><option value="QUIZ">Quiz</option><option value="TEST">Test</option><option value="PROJECT">Project</option><option value="ORAL">Oral</option></select></label><label>Maximum score<input name="maxScore" type="number" min="0.01" step="0.01" required /></label><label>Date<input name="assessedAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Create assessment</button></form>}
      {role === 'TEACHER' && activeKey === 'announcements' && <form className="role-action-form" onSubmit={submitTeacherAction}><label>Assigned class<select name="classSectionId" required><option value="">Choose class</option>{[...new Map(teacherLinks.map((link) => { const section = link.classSection as Row | undefined; return [String(section?.id ?? ''), section]; })).values()].filter((section): section is Row => Boolean(section)).map((section) => <option key={String(section.id)} value={String(section.id)}>{valueText(section.name)}</option>)}</select></label><label>Title<input name="title" required maxLength={180} /></label><label>Announcement<textarea name="body" required maxLength={10000} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Publish announcement</button></form>}
      {role === 'TEACHER' && activeKey === 'feedback' && <><form className="role-action-form" onSubmit={submitTeacherAction}><label>Student<select name="studentId" required><option value="">Choose a student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Focus for the draft (optional)<textarea name="focus" maxLength={1000} placeholder="For example: suggest practice for reading comprehension" /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Generate reviewable feedback draft</button></form>{aiDraft && <article className="data-record"><h2>AI draft · teacher review required</h2><p className="assistant-answer">{aiDraft}</p><p>Check the school records and edit this draft before sharing it with a family.</p></article>}<form className="role-action-form" onSubmit={(event) => void submitTeacherRecord(event, '/teacher/me/recommendations', (form) => ({ studentId: String(form.get('studentId')), title: String(form.get('title')), details: String(form.get('details')), dueAt: String(form.get('dueAt') || '') || undefined }))}><h2>Send a family recommendation</h2><label>Student<select name="studentId" required><option value="">Choose a student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Recommendation title<input name="title" required maxLength={160} /></label><label>Details<textarea name="details" required maxLength={4000} /></label><label>Due date<input name="dueAt" type="date" /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Save recommendation</button></form><form className="role-action-form" onSubmit={(event) => void submitTeacherRecord(event, '/teacher/me/behavior-reports', (form) => ({ studentId: String(form.get('studentId')), severity: 'NEEDS_SUPPORT', title: String(form.get('title')), details: String(form.get('details')), parentVisible: form.get('parentVisible') === 'on' }))}><h2>Report a learning or behavior concern</h2><label>Student<select name="studentId" required><option value="">Choose a student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Summary<input name="title" required maxLength={140} /></label><label>Observed details<textarea name="details" required maxLength={4000} /></label><label className="checkbox-label"><input type="checkbox" name="parentVisible" /> Share this report with the student's linked parent</label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Save concern report</button></form><form className="role-action-form" onSubmit={(event) => void submitTeacherRecord(event, '/teacher/me/skills', (form) => ({ studentId: String(form.get('studentId')), skill: String(form.get('skill')), scorePercent: Number(form.get('scorePercent')), level: String(form.get('level')), feedback: String(form.get('feedback') || '') || undefined, assessedAt: String(form.get('assessedAt')) }))}><h2>Record a skill assessment</h2><label>Student<select name="studentId" required><option value="">Choose a student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Skill<select name="skill"><option value="READING">Reading</option><option value="WRITING">Writing</option><option value="LISTENING">Listening</option><option value="SPEAKING">Speaking</option></select></label><label>Improvement percentage<input name="scorePercent" type="number" min="0" max="100" step="0.1" required /></label><label>Level / ranking<input name="level" required maxLength={60} placeholder="Developing, progressing, confident…" /></label><label>Feedback<input name="feedback" maxLength={500} /></label><label>Assessment date<input name="assessedAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Save skill record</button></form></>}
      {role === 'TEACHER' && activeKey === 'reports' && <form className="role-action-form" onSubmit={(event) => void submitTeacherRecord(event, '/teacher/me/weekly-reports', (form) => ({ studentId: String(form.get('studentId')), weekStart: String(form.get('weekStart')), summary: String(form.get('summary')) }))}><h2>Publish an approved weekly summary</h2><label>Student<select name="studentId" required><option value="">Choose a student</option>{teacherStudents.map((student) => <option key={String(student.id)} value={String(student.id)}>{valueText(student.firstName)} {valueText(student.lastName)}</option>)}</select></label><label>Week starting<input name="weekStart" type="date" required /></label><label>Teacher summary<textarea name="summary" required maxLength={5000} /></label><button className="auth-submit" type="submit" disabled={busyId === 'teacher-action'}>Publish weekly report</button></form>}
      {error && <p className="record-error" role="alert">{error}</p>}{message && <p className="record-message" role="status">{message}</p>}
      {loading ? <section className="content-panel section-empty" aria-live="polite"><p>Loading {title.toLowerCase()}…</p></section> : role === 'PARENT' && activeKey === 'attendance' ? <AttendanceCalendar records={values} language={language}/> : role === 'TEACHER' && activeKey === 'timetable' ? <WeeklySchedule records={values} language={language}/> : role === 'TEACHER' && activeKey === 'attendance' ? null : !data || !values.length ? <section className="content-panel section-empty"><p>{role === 'PARENT' && !selectedChild && activeKey !== 'children' && activeKey !== 'conversations' && activeKey !== 'notifications' && activeKey !== 'profile' ? 'No children are linked to your account yet. Ask the school administrator to link your family.' : empty}</p></section> : <section className="role-data-grid" aria-live="polite">{values.map((row, index) => <article className="data-record" key={String(row.id ?? `${rowTitle(row)}-${index}`)}><h2>{rowTitle(row)}</h2><div className="data-fields">{rowDetails(row).map(([key, value]) => <p key={key}><span>{key.replace(/([A-Z])/g, ' $1')}</span><strong>{valueText(value)}</strong></p>)}</div>{role === 'PARENT' && activeKey === 'recommendations' && typeof row.id === 'string' && <button className="auth-submit" type="button" disabled={busyId === String(row.id)} onClick={() => void updateRecommendation(String(row.id))}>{busyId === String(row.id) ? 'Saving…' : 'Mark completed'}</button>}</article>)}</section>}
    </main>
  </div>;
}

function roleLabel(role: PortalRole) { return role[0] + role.slice(1).toLowerCase(); }

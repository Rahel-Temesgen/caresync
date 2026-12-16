'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, ApiError } from '../lib/api';
import { useLanguage } from './language-provider';
import { AttendanceCalendar } from './attendance-calendar';

type Row = Record<string, unknown>;
type OperationKey = 'accounts' | 'announcements' | 'academic-years' | 'school-structure' | 'reports' | 'parent-feedback' | 'teacher-attendance' | 'student-activities' | 'fees' | 'teacher-activities';
const endpoints: Record<OperationKey, string> = {
  accounts: '/admin/student-accounts', announcements: '/admin/announcements', 'academic-years': '/admin/academic-years', 'school-structure': '/admin/school-structure', reports: '/admin/reports',
  'parent-feedback': '/admin/parent-feedback', 'teacher-attendance': '/admin/teacher-attendance', 'student-activities': '/admin/student-activities', fees: '/admin/fees', 'teacher-activities': '/admin/teacher-activities',
};
function rowsOf(value: unknown): Row[] { return Array.isArray(value) ? value.filter((item): item is Row => Boolean(item) && typeof item === 'object') : []; }
function labelOf(row: Row) { return String(row.title ?? row.name ?? row.subject ?? row.action ?? row.id ?? 'School record'); }
function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return `${value.length} item${value.length === 1 ? '' : 's'}`;
  if (typeof value === 'object') { const row = value as Row; return String(row.displayName ?? row.name ?? row.title ?? row.status ?? 'Available'); }
  return '—';
}

export function AdminOperationsSection({ kind, title, description, empty }: { kind: OperationKey; title: string; description: string; empty: string }) {
  const { t } = useLanguage();
  const [data, setData] = useState<unknown>(null);
  const [students, setStudents] = useState<Row[]>([]);
  const [parents, setParents] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const { language } = useLanguage();
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setData(await apiFetch<unknown>(endpoints[kind]));
      if (kind === 'student-activities' || kind === 'fees') setStudents(rowsOf(await apiFetch('/admin/students')));
      if (kind === 'fees') setParents(rowsOf(await apiFetch('/admin/parents')));
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load records.'); }
    finally { setLoading(false); }
  }, [kind]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function sendForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const formData = new FormData(form); setBusy(true); setError(''); setMessage('');
    try {
      if (kind === 'accounts') {
        const studentId = String(formData.get('studentId') ?? '');
        await apiFetch(`/admin/student-accounts/${studentId}`, { method: 'PATCH', body: JSON.stringify({ email: formData.get('email'), temporaryPassword: formData.get('password') }) });
        setMessage('Student login saved.');
      } else if (kind === 'announcements') {
        await apiFetch('/admin/announcements', { method: 'POST', body: JSON.stringify({ title: formData.get('title'), body: formData.get('body'), audience: 'SCHOOL' }) });
        setMessage('School announcement published.');
      } else if (kind === 'student-activities') {
        await apiFetch('/admin/student-activities', { method: 'POST', body: JSON.stringify({ studentId: formData.get('studentId'), title: formData.get('title'), category: formData.get('category'), occurredAt: formData.get('occurredAt'), note: formData.get('note') || undefined }) });
        setMessage('Student activity recorded.');
      } else if (kind === 'academic-years') {
        const startDate = String(formData.get('startDate')); const endDate = String(formData.get('endDate'));
        await apiFetch('/admin/academic-years', { method: 'POST', body: JSON.stringify({ name: formData.get('name'), startDate, endDate, terms: [{ name: String(formData.get('termName')), startDate, endDate }] }) });
        setMessage('Academic year created.');
      } else if (kind === 'fees') {
        const operation = String(formData.get('operation') ?? 'fee-type');
        if (operation === 'fee-type') {
          await apiFetch('/admin/fee-types', { method: 'POST', body: JSON.stringify({ name: formData.get('name'), description: formData.get('description') || undefined }) });
          setMessage('Fee type created.');
        } else if (operation === 'charge') {
          await apiFetch('/admin/charges', { method: 'POST', body: JSON.stringify({ studentId: formData.get('studentId'), feeTypeId: formData.get('feeTypeId'), amount: Number(formData.get('amount')), dueAt: formData.get('dueAt') }) });
          setMessage('Student charge created.');
        } else {
          const amount = Number(formData.get('amount'));
          await apiFetch('/admin/payments', { method: 'POST', body: JSON.stringify({ parentId: formData.get('parentId'), amount, paidAt: formData.get('paidAt'), reference: formData.get('reference'), method: formData.get('method'), allocations: [{ chargeId: formData.get('chargeId'), amount: Number(formData.get('allocationAmount')) }] }) });
          setMessage('Payment recorded and allocated.');
        }
      }
      form.reset(); await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The change could not be saved.'); }
    finally { setBusy(false); }
  }
  async function updateStatus(path: string, body: Row) { setBusy(true); setError(''); setMessage(''); try { await apiFetch(path, { method: 'PATCH', body: JSON.stringify(body) }); setMessage('Record updated.'); await refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update record.'); } finally { setBusy(false); } }

  const list = kind === 'school-structure' ? [] : rowsOf(data);
  const isObject = Boolean(data) && typeof data === 'object' && !Array.isArray(data);
  const recordList = list;
  const visibleRecordList = kind === 'teacher-attendance'
    ? recordList.filter((row) => String(row.date ?? '').slice(0, 10) === attendanceDate)
    : recordList;

  return <div className="admin-records"><div className="admin-record-toolbar"><div><h2>{t(title)}</h2></div><button type="button" className="record-primary" onClick={() => void refresh()} disabled={loading}>{t('Refresh')}</button></div>
    {kind === 'teacher-attendance' && <AttendanceCalendar records={recordList} selectedDate={attendanceDate} onSelectDate={setAttendanceDate} language={language}/>}
    {error && <p className="record-error" role="alert">{error}</p>}{message && <p className="record-message" role="status">{message}</p>}
    {kind === 'accounts' && <form className="role-action-form" onSubmit={sendForm}><label>Student<select required name="studentId"><option value="">Choose a student</option>{rowsOf(data).map((row) => <option key={String(row.id)} value={String(row.id)}>{displayValue(row.firstName)} {displayValue(row.lastName)} · {displayValue(row.studentNumber)}</option>)}</select></label><label>Login email<input type="email" name="email" required /></label><label>Temporary password<input type="password" name="password" minLength={10} maxLength={128} required /></label><button className="auth-submit" disabled={busy}>Save login</button></form>}
    {kind === 'announcements' && <form className="role-action-form" onSubmit={sendForm}><label>Title<input name="title" maxLength={180} required /></label><label>Announcement<textarea name="body" maxLength={10000} required /></label><button className="auth-submit" disabled={busy}>Publish to school</button></form>}
    {kind === 'student-activities' && <form className="role-action-form" onSubmit={sendForm}><label>Student<select required name="studentId"><option value="">Choose a student</option>{students.map((row) => <option key={String(row.id)} value={String(row.id)}>{displayValue(row.firstName)} {displayValue(row.lastName)} · {displayValue(row.studentNumber)}</option>)}</select></label><label>Activity<input name="title" maxLength={160} required /></label><label>Category<input name="category" maxLength={80} required placeholder="Sport, club, event…" /></label><label>Date<input name="occurredAt" type="date" required /></label><label>Note<input name="note" maxLength={500} /></label><button className="auth-submit" disabled={busy}>Record activity</button></form>}
    {kind === 'academic-years' && <form className="role-action-form" onSubmit={sendForm}><label>Academic year name<input name="name" required maxLength={80} placeholder="2027–2028" /></label><label>First term name<input name="termName" required maxLength={80} defaultValue="Term 1" /></label><label>Start date<input name="startDate" type="date" required /></label><label>End date<input name="endDate" type="date" required /></label><button className="auth-submit" disabled={busy}>Create year and first term</button></form>}
    {kind === 'fees' && <><form className="role-action-form" onSubmit={sendForm}><input type="hidden" name="operation" value="fee-type" /><h3>Add fee type</h3><label>Fee name<input name="name" required maxLength={120} /></label><label>Description<input name="description" maxLength={300} /></label><button className="auth-submit" disabled={busy}>Add fee type</button></form><form className="role-action-form" onSubmit={sendForm}><input type="hidden" name="operation" value="charge" /><h3>Charge a student</h3><label>Student<select name="studentId" required><option value="">Choose student</option>{students.map((student) => <option key={String(student.id)} value={String(student.id)}>{displayValue(student.firstName)} {displayValue(student.lastName)} · {displayValue(student.studentNumber)}</option>)}</select></label><label>Fee type<select name="feeTypeId" required><option value="">Choose fee</option>{rowsOf((data as Row | null)?.feeTypes).map((feeType) => <option key={String(feeType.id)} value={String(feeType.id)}>{displayValue(feeType.name)}</option>)}</select></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Due date<input name="dueAt" type="date" required /></label><button className="auth-submit" disabled={busy}>Create charge</button></form><form className="role-action-form" onSubmit={sendForm}><input type="hidden" name="operation" value="payment" /><h3>Record a family payment</h3><label>Parent<select name="parentId" required><option value="">Choose parent</option>{parents.map((parent) => { const user = parent.user as Row | undefined; return <option key={String(parent.id)} value={String(parent.id)}>{displayValue(user?.displayName)} · {displayValue(user?.email)}</option>; })}</select></label><label>Linked charge<select name="chargeId" required><option value="">Choose charge</option>{rowsOf((data as Row | null)?.charges).map((charge) => { const student = charge.student as Row | undefined; const feeType = charge.feeType as Row | undefined; return <option key={String(charge.id)} value={String(charge.id)}>{displayValue(student?.firstName)} {displayValue(student?.lastName)} · {displayValue(feeType?.name)} · {displayValue(charge.amount)} ({displayValue(charge.status)})</option>; })}</select></label><label>Payment amount<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Amount to allocate<input name="allocationAmount" type="number" min="0.01" step="0.01" required /></label><label>Received date<input name="paidAt" type="date" required /></label><label>Reference<input name="reference" required minLength={4} maxLength={80} /></label><label>Payment method<input name="method" required minLength={2} maxLength={40} /></label><button className="auth-submit" disabled={busy}>Record payment</button></form><section className="role-data-grid">{rowsOf((data as Row | null)?.charges).map((charge) => <article className="data-record" key={String(charge.id)}><h3>{labelOf(charge.student as Row ?? {})} · {displayValue((charge.feeType as Row | undefined)?.name)}</h3><p>{displayValue(charge.amount)} · {displayValue(charge.status)} · due {displayValue(charge.dueAt)}</p></article>)}</section><section className="role-data-grid">{rowsOf((data as Row | null)?.payments).map((payment) => { const parent = payment.parent as Row | undefined; const user = parent?.user as Row | undefined; return <article className="data-record" key={String(payment.id)}><h3>{displayValue(user?.displayName)} · {displayValue(payment.reference)}</h3><p>{displayValue(payment.amount)} · {displayValue(payment.method)} · {displayValue(payment.paidAt)} · {rowsOf(payment.allocations).length} allocation(s)</p></article>; })}{!rowsOf((data as Row | null)?.payments).length && <p className="record-empty">No payments recorded yet.</p>}</section></>}
    {loading ? <p className="record-empty">Loading {title.toLowerCase()}…</p> : kind === 'school-structure' && isObject ? <div className="role-data-grid">{Object.entries(data as Row).map(([key, value]) => <article className="data-record" key={key}><h3>{key.replace(/([A-Z])/g, ' $1')}</h3><p>{displayValue(value)}</p></article>)}</div> : kind === 'reports' && isObject ? <div className="role-data-grid">{Object.entries(data as Row).map(([key, value]) => <article className="data-record" key={key}><h3>{key.replace(/([A-Z])/g, ' $1')}</h3><p>{displayValue(value)}</p></article>)}</div> : kind === 'fees' && isObject ? <section className="role-data-grid">{rowsOf((data as Row).feeTypes).map((row) => <article className="data-record" key={String(row.id)}><h3>{displayValue(row.name)}</h3><p>{displayValue(row.description)}</p></article>)}</section> : <div className="record-list">{visibleRecordList.map((row, index) => <article className="record-row" key={String(row.id ?? `${labelOf(row)}-${index}`)}><div><strong>{labelOf(row)}</strong><span>{Object.entries(row).filter(([key, value]) => key !== 'id' && value !== null && (typeof value !== 'object')).slice(0, 3).map(([key, value]) => `${key}: ${displayValue(value)}`).join(' · ')}</span></div><div className="record-actions">{kind === 'parent-feedback' && typeof row.id === 'string' && <button type="button" disabled={busy} onClick={() => void updateStatus(`/admin/parent-feedback/${row.id}`, { status: row.status === 'RESOLVED' ? 'OPEN' : 'RESOLVED' })}>{row.status === 'RESOLVED' ? 'Reopen' : 'Resolve'}</button>}{kind === 'teacher-attendance' && typeof row.id === 'string' && <select aria-label="Teacher attendance status" value={String(row.status ?? 'PRESENT')} onChange={(event) => void updateStatus(`/admin/teacher-attendance/${row.id}`, { status: event.target.value })}><option value="PRESENT">Present</option><option value="LATE">Late</option><option value="ABSENT">Absent</option><option value="EXCUSED">Excused</option></select>}</div></article>)}{!visibleRecordList.length && !loading && <p className="record-empty">{kind === 'teacher-attendance' ? 'No staff attendance is recorded on this date.' : empty}</p>}</div>}
  </div>;
}

'use client';

type Row = Record<string, unknown>;
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function row(value: unknown): Row { return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}; }
function value(value: unknown) { return value === null || value === undefined ? '' : typeof value === 'string' || typeof value === 'number' ? String(value) : ''; }

export function WeeklySchedule({ records, language = 'en' }: { records: Row[]; language?: 'en' | 'am' }) {
  const days = language === 'am' ? ['እሑድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'] : weekdays;
  const assignments = [...records].sort((a, b) => Number(a.dayOfWeek) - Number(b.dayOfWeek) || value(a.startsAt).localeCompare(value(b.startsAt)));
  return <section className="schedule-table-panel content-panel">
    <div className="panel-heading"><h2>{language === 'am' ? 'የሳምንት የጊዜ ሰሌዳ' : 'Weekly timetable'}</h2></div>
    {assignments.length ? <div className="schedule-table-scroll"><table className="schedule-table"><thead><tr>{(language === 'am' ? ['ቀን', 'ሰዓት', 'ትምህርት', 'ክፍል', 'መምህር', 'ክፍል ቁጥር'] : ['Day', 'Time', 'Subject', 'Class', 'Teacher', 'Room']).map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{assignments.map((entry, index) => {
      const assignment = row(entry.teachingAssignment);
      const subject = row(assignment.subject);
      const teacher = row(entry.teacher);
      const user = row(teacher.user);
      const section = row(entry.classSection ?? assignment.classSection);
      const day = Number(entry.dayOfWeek);
      return <tr key={value(entry.id) || `${day}-${value(entry.startsAt)}-${index}`}><td>{days[day] ?? '—'}</td><td>{value(entry.startsAt)}–{value(entry.endsAt)}</td><td><strong>{value(subject.name) || value(entry.subject) || '—'}</strong></td><td>{value(section.name) || value(entry.className) || '—'}</td><td>{value(user.displayName) || '—'}</td><td>{value(entry.room) || '—'}</td></tr>;
    })}</tbody></table></div> : <p className="schedule-empty">{language === 'am' ? 'የሳምንት የጊዜ ሰሌዳ ገና አልተመዘገበም።' : 'No timetable entries have been scheduled yet.'}</p>}
  </section>;
}

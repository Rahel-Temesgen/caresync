'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type AttendanceRow = { date?: unknown; status?: unknown };
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (value: number) => String(value).padStart(2, '0');
function dateKey(value: unknown) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(String(value ?? ''));
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function AttendanceCalendar({ records, selectedDate, onSelectDate, language = 'en', monthKey, onMonthChange }: {
  records: AttendanceRow[]; selectedDate?: string; onSelectDate?: (date: string) => void; language?: 'en' | 'am'; monthKey?: string; onMonthChange?: (month: string) => void;
}) {
  const [month, setMonth] = useState(() => monthKey ? new Date(`${monthKey}-01T00:00:00`) : new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  useEffect(() => { if (monthKey) setMonth(new Date(`${monthKey}-01T00:00:00`)); }, [monthKey]);
  const statuses = useMemo(() => {
    const grouped = new Map<string, string[]>();
    for (const record of records) {
      const key = dateKey(record.date);
      if (!key) continue;
      grouped.set(key, [...(grouped.get(key) ?? []), String(record.status ?? 'Recorded')]);
    }
    return new Map([...grouped].map(([key, values]) => [key, values.length > 1 ? `${values.length} ${language === 'am' ? 'መዝገቦች' : 'records'}` : values[0]]));
  }, [language, records]);
  const firstWeekday = month.getDay();
  const start = new Date(month.getFullYear(), month.getMonth(), 1 - firstWeekday);
  const days = Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  const title = new Intl.DateTimeFormat(language === 'am' ? 'am-ET' : 'en-US', { month: 'long', year: 'numeric' }).format(month);
  const headings = language === 'am' ? ['እሑድ', 'ሰኞ', 'ማክሰ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'] : dayNames;

  return <section className="attendance-calendar content-panel" aria-label={language === 'am' ? 'የመገኘት ወርሃዊ ቀን መቁጠሪያ' : 'Monthly attendance calendar'}>
    <div className="calendar-heading"><h2>{title}</h2><div><button type="button" aria-label={language === 'am' ? 'ቀዳሚ ወር' : 'Previous month'} onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() - 1, 1); setMonth(next); onMonthChange?.(`${next.getFullYear()}-${pad(next.getMonth() + 1)}`); }}><ChevronLeft size={18}/></button><button type="button" aria-label={language === 'am' ? 'ቀጣይ ወር' : 'Next month'} onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() + 1, 1); setMonth(next); onMonthChange?.(`${next.getFullYear()}-${pad(next.getMonth() + 1)}`); }}><ChevronRight size={18}/></button></div></div>
    <div className="attendance-calendar-scroll"><table><thead><tr>{headings.map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead><tbody>{Array.from({ length: 6 }, (_, week) => <tr key={week}>{days.slice(week * 7, week * 7 + 7).map((date) => {
      const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      const rawStatus = statuses.get(key);
      const statusKey = rawStatus?.toLowerCase();
      const status = language === 'am' ? ({ present: 'ተገኝቷል', absent: 'አልተገኘም', late: 'ዘግይቷል', excused: 'በምክንያት ቀርቷል' } as Record<string, string>)[statusKey ?? ''] ?? rawStatus : rawStatus;
      const isCurrentMonth = date.getMonth() === month.getMonth();
      return <td key={key} className={`${isCurrentMonth ? '' : 'outside-month'} ${selectedDate === key ? 'selected-day' : ''}`}>
        <button type="button" disabled={!onSelectDate} onClick={() => onSelectDate?.(key)} aria-pressed={selectedDate === key} aria-label={`${key}${status ? `: ${status}` : ''}`}>
          <span>{date.getDate()}</span>{status && <em className={`attendance-status status-${rawStatus?.toLowerCase() ?? ''}`}>{status}</em>}
        </button>
      </td>;
    })}</tr>)}</tbody></table></div>
    <p className="calendar-legend">{language === 'am' ? 'ቀን ይምረጡ ወይም ሁኔታ የተመዘገበባቸውን ቀኖች ይመልከቱ።' : 'Choose a date or review days with recorded attendance.'}</p>
  </section>;
}

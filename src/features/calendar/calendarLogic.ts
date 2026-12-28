import { addDays, addMonths, daysBetween, isRecurrence } from '../../lib/dates';
import { utcToZoned, zonedTimeToUtc } from '../../lib/zoned';
import type { Goal } from '../goals/types';
import type { Task } from '../tasks/types';
import type { CalendarEvent } from './types';

export interface CalendarItem {
  key: string;
  kind: 'event' | 'task' | 'goal';
  id: string;
  title: string;
  start: number;
  end: number;
  allDay: boolean;
  category: string | null;
  done: boolean;
  recurring: boolean;
}

const MAX_OCCURRENCES = 5000;

/** Etkinliğin (tekrarlıysa tekrarlarının) verilen aralıktaki örneklerini üretir. Saat duvar saati olarak korunur. */
export function expandEvent(ev: CalendarEvent, rangeStart: number, rangeEnd: number, tz: string): CalendarItem[] {
  const s = Date.parse(ev.starts_at);
  const e = Date.parse(ev.ends_at);
  const rule = ev.recurrence_rule;
  const recurring = isRecurrence(rule);
  const make = (start: number, end: number): CalendarItem => ({
    key: `${ev.id}:${start}`,
    kind: 'event',
    id: ev.id,
    title: ev.title,
    start,
    end,
    allDay: ev.all_day,
    category: ev.category,
    done: false,
    recurring,
  });

  if (!isRecurrence(rule)) return s < rangeEnd && e > rangeStart ? [make(s, e)] : [];

  const first = utcToZoned(s, tz);
  const duration = e - s;
  const spanDays = ev.all_day ? Math.max(1, daysBetween(first.date, utcToZoned(e, tz).date)) : 0;
  const rangeStartDate = utcToZoned(rangeStart, tz).date;
  const lead = Math.max(0, daysBetween(first.date, rangeStartDate) - Math.ceil(duration / 86400000) - 2);
  let n = rule === 'FREQ=DAILY' ? lead : rule === 'FREQ=WEEKLY' ? Math.floor(lead / 7) : Math.floor(lead / 31);

  const out: CalendarItem[] = [];
  for (let i = 0; i < MAX_OCCURRENCES; i++, n++) {
    const date = rule === 'FREQ=DAILY' ? addDays(first.date, n) : rule === 'FREQ=WEEKLY' ? addDays(first.date, 7 * n) : addMonths(first.date, n);
    const start = zonedTimeToUtc(date, ev.all_day ? '00:00' : first.time, tz);
    if (start >= rangeEnd) break;
    const end = ev.all_day ? zonedTimeToUtc(addDays(date, spanDays), '00:00', tz) : start + duration;
    if (end > rangeStart) out.push(make(start, end));
  }
  return out;
}

/** Vadesi olan görevleri takvimde tüm gün öğesi olarak gösterir. */
export function taskItems(tasks: Task[], tz: string): CalendarItem[] {
  const out: CalendarItem[] = [];
  for (const t of tasks) {
    if (!t.due_date) continue;
    out.push({
      key: `task:${t.id}`,
      kind: 'task',
      id: t.id,
      title: t.title,
      start: zonedTimeToUtc(t.due_date, '00:00', tz),
      end: zonedTimeToUtc(addDays(t.due_date, 1), '00:00', tz),
      allDay: true,
      category: t.category,
      done: t.completed_at !== null,
      recurring: false,
    });
  }
  return out;
}

/** Bitiş tarihi olan hedefleri takvimde tüm gün öğesi olarak gösterir. */
export function goalItems(goals: Goal[], tz: string): CalendarItem[] {
  const out: CalendarItem[] = [];
  for (const g of goals) {
    if (!g.end_date) continue;
    out.push({
      key: `goal:${g.id}`,
      kind: 'goal',
      id: g.id,
      title: g.title,
      start: zonedTimeToUtc(g.end_date, '00:00', tz),
      end: zonedTimeToUtc(addDays(g.end_date, 1), '00:00', tz),
      allDay: true,
      category: g.category,
      done: g.completed_at !== null,
      recurring: false,
    });
  }
  return out;
}

export function dayBounds(date: string, tz: string): [number, number] {
  return [zonedTimeToUtc(date, '00:00', tz), zonedTimeToUtc(addDays(date, 1), '00:00', tz)];
}

export function sortItems(items: CalendarItem[]): CalendarItem[] {
  return [...items].sort((a, b) => {
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    if (a.start !== b.start) return a.start - b.start;
    return a.title.localeCompare(b.title, 'tr');
  });
}

export function itemsOnDay(items: CalendarItem[], date: string, tz: string): CalendarItem[] {
  const [from, to] = dayBounds(date, tz);
  return sortItems(items.filter((it) => it.start < to && it.end > from));
}

function overlaps(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  return a.start < b.end && a.end > b.start;
}

/** Saatli etkinlikler arasında çakışan öğelerin anahtarları. */
export function conflictKeys(items: CalendarItem[]): Set<string> {
  const timed = items.filter((i) => i.kind === 'event' && !i.allDay);
  const keys = new Set<string>();
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      if (overlaps(timed[i], timed[j])) {
        keys.add(timed[i].key);
        keys.add(timed[j].key);
      }
    }
  }
  return keys;
}

export interface ConflictPair { candidate: CalendarItem; other: CalendarItem }

/** Yeni/düzenlenen etkinliğin önümüzdeki `days` günde başka saatli etkinliklerle çakışmalarını bulur. */
export function findEventConflicts(
  candidate: CalendarEvent,
  others: CalendarEvent[],
  tz: string,
  days = 90,
): ConflictPair[] {
  if (candidate.all_day) return [];
  const from = Date.parse(candidate.starts_at);
  const to = from + days * 86400000;
  const mine = expandEvent(candidate, from, to, tz);
  const pairs: ConflictPair[] = [];
  for (const ev of others) {
    if (ev.id === candidate.id || ev.all_day) continue;
    for (const other of expandEvent(ev, from, to, tz)) {
      for (const c of mine) if (overlaps(c, other)) pairs.push({ candidate: c, other });
    }
  }
  return pairs.sort((a, b) => a.candidate.start - b.candidate.start);
}

export function mondayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return addDays(date, -((wd + 6) % 7));
}

/** Ayın görüneceği 6 haftalık (42 gün) ızgara. */
export function monthGrid(date: string): string[] {
  const [y, m] = date.split('-').map(Number);
  const first = `${y}-${String(m).padStart(2, '0')}-01`;
  const start = mondayOf(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function formatTime(ms: number, tz: string): string {
  return utcToZoned(ms, tz).time;
}

export function formatDayTitle(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

export function formatMonthTitle(date: string): string {
  const [y, m] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function formatShortDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

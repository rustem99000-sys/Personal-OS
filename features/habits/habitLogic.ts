import { addDays, daysBetween } from '../../lib/dates';
import { mondayOf, monthGrid } from '../calendar/calendarLogic';
import type { Habit } from './types';
import { WEEKDAY_SHORT } from './types';

type Schedule = Pick<Habit, 'frequency' | 'weekdays' | 'weekly_target'>;

/** 1 = Pazartesi ... 7 = Pazar */
export function isoWeekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
}

export function shortWeekday(date: string): string {
  return WEEKDAY_SHORT[isoWeekday(date) - 1];
}

/** Günlük/belirli gün alışkanlıkları için o gün planlı mı? Haftalık hedefte her gün yapılabilir. */
export function isScheduled(h: Schedule, date: string): boolean {
  if (h.frequency === 'custom') return h.weekdays.includes(isoWeekday(date));
  return true;
}

/** Hesapların başlangıç günü: oluşturulma günü ya da daha eski bir kayıt varsa o gün. */
export function effectiveStart(createdDate: string, done: Set<string>): string {
  let start = createdDate;
  for (const d of done) if (d < start) start = d;
  return start;
}

function countInWeek(done: Set<string>, weekStart: string): number {
  let n = 0;
  for (let i = 0; i < 7; i++) if (done.has(addDays(weekStart, i))) n++;
  return n;
}

const target = (h: Schedule) => h.weekly_target ?? 1;
const MAX_DAYS = 3650;

/** Mevcut seri. Bugün henüz yapılmadıysa seri bozulmaz (gün bitene kadar şans var). */
export function currentStreak(h: Schedule, done: Set<string>, today: string, start: string): number {
  if (h.frequency === 'weekly') {
    const t = target(h);
    let streak = 0;
    let ws = mondayOf(today);
    if (countInWeek(done, ws) >= t) streak++;
    ws = addDays(ws, -7);
    const firstWeek = mondayOf(start);
    while (ws >= firstWeek && countInWeek(done, ws) >= t) {
      streak++;
      ws = addDays(ws, -7);
    }
    return streak;
  }
  let streak = 0;
  for (let i = 0; i < MAX_DAYS; i++) {
    const d = addDays(today, -i);
    if (d < start) break;
    if (!isScheduled(h, d)) continue;
    if (done.has(d)) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

export function bestStreak(h: Schedule, done: Set<string>, today: string, start: string): number {
  let best = 0;
  let run = 0;
  if (h.frequency === 'weekly') {
    const t = target(h);
    for (let ws = mondayOf(start); ws <= mondayOf(today); ws = addDays(ws, 7)) {
      if (countInWeek(done, ws) >= t) {
        run++;
        best = Math.max(best, run);
      } else if (addDays(ws, 6) < today) {
        run = 0;
      }
    }
    return best;
  }
  const days = daysBetween(start, today);
  for (let i = 0; i <= days; i++) {
    const d = addDays(start, i);
    if (!isScheduled(h, d)) continue;
    if (done.has(d)) {
      run++;
      best = Math.max(best, run);
    } else if (d < today) {
      run = 0;
    }
  }
  return best;
}

export interface Completion { rate: number | null; done: number; total: number }

/**
 * Son 30 günün (haftalıkta son 4 tam haftanın) tamamlanma oranı. Günlük/belirli gün: bugün yalnızca yapıldıysa sayılır.
 * Yeterli veri yoksa oran null döner (uydurma yüzde gösterilmez).
 */
export function completionRate(h: Schedule, done: Set<string>, today: string, start: string): Completion {
  let total = 0;
  let count = 0;
  if (h.frequency === 'weekly') {
    const t = target(h);
    const thisMonday = mondayOf(today);
    const firstMonday = mondayOf(start);
    for (let i = 1; i <= 4; i++) {
      const ws = addDays(thisMonday, -7 * i);
      if (ws < firstMonday) break;
      total += t;
      count += Math.min(countInWeek(done, ws), t);
    }
  } else {
    const from = start > addDays(today, -29) ? start : addDays(today, -29);
    const days = daysBetween(from, today);
    for (let i = 0; i <= days; i++) {
      const d = addDays(from, i);
      if (!isScheduled(h, d)) continue;
      if (d === today) {
        if (done.has(d)) {
          total++;
          count++;
        }
      } else {
        total++;
        if (done.has(d)) count++;
      }
    }
  }
  return { rate: total > 0 ? Math.round((count / total) * 100) : null, done: count, total };
}

/** Son `days` gündeki (bugün hariç) planlı ama yapılmamış günler. Haftalık hedefte eksik gün kavramı yoktur. */
export function missedDays(h: Schedule, done: Set<string>, today: string, start: string, days = 7): string[] {
  if (h.frequency === 'weekly') return [];
  const out: string[] = [];
  for (let i = days; i >= 1; i--) {
    const d = addDays(today, -i);
    if (d < start) continue;
    if (isScheduled(h, d) && !done.has(d)) out.push(d);
  }
  return out;
}

export function weeklyProgress(h: Schedule, done: Set<string>, today: string): { count: number; target: number } {
  return { count: countInWeek(done, mondayOf(today)), target: target(h) };
}

export interface WeekPoint { weekStart: string; done: number; scheduled: number; percent: number | null }

/** Son `weeks` haftanın (eskiden yeniye) tamamlanma noktaları, ilerleme grafiği için. */
export function weeklySeries(h: Schedule, done: Set<string>, today: string, start: string, weeks = 8): WeekPoint[] {
  const out: WeekPoint[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = addDays(mondayOf(today), -7 * i);
    const we = addDays(ws, 6);
    if (we < start) {
      out.push({ weekStart: ws, done: 0, scheduled: 0, percent: null });
      continue;
    }
    if (h.frequency === 'weekly') {
      const t = target(h);
      const d = Math.min(countInWeek(done, ws), t);
      out.push({ weekStart: ws, done: d, scheduled: t, percent: Math.round((d / t) * 100) });
      continue;
    }
    let scheduled = 0;
    let d = 0;
    for (let k = 0; k < 7; k++) {
      const day = addDays(ws, k);
      if (day < start || day > today || !isScheduled(h, day)) continue;
      scheduled++;
      if (done.has(day)) d++;
    }
    out.push({ weekStart: ws, done: d, scheduled, percent: scheduled > 0 ? Math.round((d / scheduled) * 100) : null });
  }
  return out;
}

export type DayStatus = 'done' | 'missed' | 'pending' | 'off' | 'future' | 'before';

export function dayStatus(h: Schedule, done: Set<string>, date: string, today: string, start: string): DayStatus {
  if (date > today) return 'future';
  if (done.has(date)) return 'done';
  if (date < start) return 'before';
  if (h.frequency === 'weekly' || !isScheduled(h, date)) return 'off';
  return date === today ? 'pending' : 'missed';
}

export function monthCells(h: Schedule, done: Set<string>, anyDateInMonth: string, today: string, start: string) {
  const month = anyDateInMonth.slice(0, 7);
  return monthGrid(anyDateInMonth).map((date) => ({
    date,
    inMonth: date.slice(0, 7) === month,
    status: dayStatus(h, done, date, today, start),
  }));
}

import { addDays } from '../../lib/dates';
import { secondsInRange } from './educationLogic';
import type { EducationGoals, ExamItem, ExamResult, ExamType, StudySession, Subject } from './types';

/** ÖSYM net formülü: doğru − yanlış/4 (TYT, AYT ve YDT). Tam sayılarla hesaplanır. */
export function netOf(correct: number, wrong: number): number {
  return (4 * correct - wrong) / 4;
}

export function formatNet(n: number): string {
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function formatDelta(n: number): string {
  if (n === 0) return '0';
  const s = formatNet(Math.abs(n));
  return n > 0 ? `+${s}` : `−${s}`;
}

export interface ExamRow {
  exam: ExamResult;
  items: ExamItem[];
  correct: number;
  wrong: number;
  blank: number;
  net: number;
}

/** Denemeleri tarihe göre eskiden yeniye sıralı, toplam netleriyle döndürür. */
export function buildExamRows(exams: ExamResult[], items: ExamItem[]): ExamRow[] {
  const byExam = new Map<string, ExamItem[]>();
  for (const it of items) {
    const list = byExam.get(it.exam_id);
    if (list) list.push(it);
    else byExam.set(it.exam_id, [it]);
  }
  return exams
    .map((exam) => {
      const list = byExam.get(exam.id) ?? [];
      let correct = 0;
      let wrong = 0;
      let blank = 0;
      for (const it of list) {
        correct += it.correct;
        wrong += it.wrong;
        blank += it.blank;
      }
      return { exam, items: list, correct, wrong, blank, net: netOf(correct, wrong) };
    })
    .sort((a, b) => a.exam.taken_on.localeCompare(b.exam.taken_on) || a.exam.created_at.localeCompare(b.exam.created_at));
}

/** Aynı türdeki bir önceki deneme (eskiden yeniye sıralı listede). */
export function previousRow(rows: ExamRow[], row: ExamRow): ExamRow | null {
  const same = rows.filter((r) => r.exam.exam_type === row.exam.exam_type);
  const i = same.findIndex((r) => r.exam.id === row.exam.id);
  return i > 0 ? same[i - 1] : null;
}

export interface TrendPoint { id: string; label: string; date: string; net: number }

export function trend(rows: ExamRow[], type: ExamType): TrendPoint[] {
  return rows
    .filter((r) => r.exam.exam_type === type)
    .map((r) => ({ id: r.exam.id, label: r.exam.name ?? type, date: r.exam.taken_on, net: r.net }));
}

export interface SubjectAnalysis {
  subjectId: string;
  name: string;
  count: number;
  average: number;
  best: number;
  latest: number;
  previous: number | null;
  delta: number | null;
}

export function subjectAnalysis(rows: ExamRow[], type: ExamType, subjects: Subject[]): SubjectAnalysis[] {
  const out: SubjectAnalysis[] = [];
  for (const s of subjects) {
    const nets: number[] = [];
    for (const r of rows) {
      if (r.exam.exam_type !== type) continue;
      const it = r.items.find((x) => x.subject_id === s.id);
      if (it) nets.push(netOf(it.correct, it.wrong));
    }
    if (nets.length === 0) continue;
    const latest = nets[nets.length - 1];
    const previous = nets.length > 1 ? nets[nets.length - 2] : null;
    out.push({
      subjectId: s.id,
      name: s.name,
      count: nets.length,
      average: nets.reduce((a, b) => a + b, 0) / nets.length,
      best: Math.max(...nets),
      latest,
      previous,
      delta: previous === null ? null : latest - previous,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

export interface DayPoint { date: string; seconds: number }

export function dailySeries(sessions: StudySession[], today: string, tz: string, days = 7): DayPoint[] {
  const out: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    out.push({ date, seconds: secondsInRange(sessions, date, date, tz) });
  }
  return out;
}

export interface GoalProgress {
  key: string;
  label: string;
  current: number | null;
  target: number;
  percent: number | null;
  unit: string;
}

export function goalProgress(goals: EducationGoals, todaySeconds: number, weekSeconds: number, rows: ExamRow[]): GoalProgress[] {
  const out: GoalProgress[] = [];
  const pct = (cur: number, target: number) => Math.min(100, Math.round((cur / target) * 100));
  if (goals.daily_minutes) {
    const cur = Math.floor(todaySeconds / 60);
    out.push({ key: 'daily', label: 'Günlük çalışma', current: cur, target: goals.daily_minutes, percent: pct(cur, goals.daily_minutes), unit: 'dk' });
  }
  if (goals.weekly_minutes) {
    const cur = Math.floor(weekSeconds / 60);
    out.push({ key: 'weekly', label: 'Haftalık çalışma', current: cur, target: goals.weekly_minutes, percent: pct(cur, goals.weekly_minutes), unit: 'dk' });
  }
  for (const [type, target] of [['TYT', goals.target_net_tyt], ['AYT', goals.target_net_ayt]] as const) {
    if (target === undefined) continue;
    const latest = [...rows].reverse().find((r) => r.exam.exam_type === type);
    out.push({
      key: `net-${type}`,
      label: `${type} hedef net (son deneme)`,
      current: latest ? latest.net : null,
      target,
      percent: latest && target > 0 ? Math.max(0, Math.min(100, Math.round((latest.net / target) * 100))) : null,
      unit: 'net',
    });
  }
  return out;
}

import { addDays } from '../../lib/dates';
import { utcToZoned } from '../../lib/zoned';
import { mondayOf } from '../calendar/calendarLogic';
import type { StudySession, Subject, Topic } from './types';

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0 dk';
  const m = Math.round(seconds / 60);
  if (m < 1) return '<1 dk';
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${m} dk`;
  return r > 0 ? `${h} sa ${r} dk` : `${h} sa`;
}

export function sessionDate(s: Pick<StudySession, 'started_at'>, tz: string): string {
  return utcToZoned(Date.parse(s.started_at), tz).date;
}

/** [from, to] (dahil) tarih aralığındaki toplam çalışma süresi (saniye). */
export function secondsInRange(sessions: StudySession[], from: string, to: string, tz: string): number {
  let total = 0;
  for (const s of sessions) {
    const d = sessionDate(s, tz);
    if (d >= from && d <= to) total += s.duration_seconds;
  }
  return total;
}

export function todayAndWeek(sessions: StudySession[], today: string, tz: string): { today: number; week: number } {
  const monday = mondayOf(today);
  return {
    today: secondsInRange(sessions, today, today, tz),
    week: secondsInRange(sessions, monday, addDays(monday, 6), tz),
  };
}

export interface SubjectStat {
  subjectId: string;
  name: string;
  seconds: number;
  sessions: number;
  questions: number;
  correct: number;
  wrong: number;
  /** doğru / (doğru + yanlış); hiç cevap yoksa null */
  accuracy: number | null;
}

export function subjectStats(subjects: Subject[], sessions: StudySession[]): SubjectStat[] {
  const map = new Map<string, SubjectStat>();
  for (const s of subjects) {
    map.set(s.id, { subjectId: s.id, name: s.name, seconds: 0, sessions: 0, questions: 0, correct: 0, wrong: 0, accuracy: null });
  }
  for (const ses of sessions) {
    const st = map.get(ses.subject_id);
    if (!st) continue;
    st.seconds += ses.duration_seconds;
    st.sessions += 1;
    st.questions += ses.question_count;
    st.correct += ses.correct_count;
    st.wrong += ses.wrong_count;
  }
  const out = [...map.values()];
  for (const st of out) {
    const answered = st.correct + st.wrong;
    st.accuracy = answered > 0 ? Math.round((st.correct / answered) * 100) : null;
  }
  return out.sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name, 'tr'));
}

export interface TopicProgress { total: number; completed: number; inProgress: number; percent: number | null }

export function topicProgress(topics: Topic[]): TopicProgress {
  const completed = topics.filter((t) => t.status === 'completed').length;
  const inProgress = topics.filter((t) => t.status === 'in_progress').length;
  return {
    total: topics.length,
    completed,
    inProgress,
    percent: topics.length > 0 ? Math.round((completed / topics.length) * 100) : null,
  };
}

export function topicsNeedingReview(topics: Topic[]): Topic[] {
  return topics.filter((t) => t.needs_review);
}

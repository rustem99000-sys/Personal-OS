// Kronometre durumu zaman damgalarıyla tutulur; sayfa yenilense ya da kapansa bile süre doğru kalır.
export interface TimerState {
  subjectId: string;
  topicId: string | null;
  startedAt: number;
  accumulatedMs: number;
  segmentStart: number | null;
}

const KEY = 'pos-study-timer';

export function loadTimer(): TimerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<TimerState>;
    const okTopic = v.topicId === null || typeof v.topicId === 'string';
    const okSeg = v.segmentStart === null || typeof v.segmentStart === 'number';
    if (typeof v.subjectId === 'string' && typeof v.startedAt === 'number' && typeof v.accumulatedMs === 'number' && okTopic && okSeg) {
      return v as TimerState;
    }
  } catch {
    /* bozuk veya erişilemeyen depolama */
  }
  return null;
}

export function saveTimer(t: TimerState | null): void {
  try {
    if (t) localStorage.setItem(KEY, JSON.stringify(t));
    else localStorage.removeItem(KEY);
  } catch {
    /* depolama erişilemez */
  }
}

export function startTimer(subjectId: string, topicId: string | null, now: number): TimerState {
  return { subjectId, topicId, startedAt: now, accumulatedMs: 0, segmentStart: now };
}

export function elapsedMs(t: TimerState, now: number): number {
  return t.accumulatedMs + (t.segmentStart !== null ? Math.max(0, now - t.segmentStart) : 0);
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  return { ...t, accumulatedMs: elapsedMs(t, now), segmentStart: null };
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  return t.segmentStart === null ? { ...t, segmentStart: now } : t;
}

export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

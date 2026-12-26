// Tarihler "YYYY-MM-DD" metni olarak tutulur (veritabanındaki date alanı). Saat dilimi kayması olmaması için
// hesaplar UTC üzerinden yapılır.

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toISO(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

function parse(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function todayISO(timeZone?: string): string {
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', opts).format(new Date());
  }
}

export function addDays(iso: string, n: number): string {
  const { y, m, d } = parse(iso);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addMonths(iso: string, n: number): string {
  const { y, m, d } = parse(iso);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const lastDay = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return toISO(ny, nm, Math.min(d, lastDay));
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = parse(fromIso);
  const b = parse(toIso);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

export function formatDate(iso: string): string {
  const { y, m, d } = parse(iso);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export type Recurrence = 'FREQ=DAILY' | 'FREQ=WEEKLY' | 'FREQ=MONTHLY';

export const RECURRENCE_LABELS: Record<Recurrence, string> = {
  'FREQ=DAILY': 'Her gün',
  'FREQ=WEEKLY': 'Her hafta',
  'FREQ=MONTHLY': 'Her ay',
};

export function isRecurrence(value: string | null | undefined): value is Recurrence {
  return value === 'FREQ=DAILY' || value === 'FREQ=WEEKLY' || value === 'FREQ=MONTHLY';
}

export function nextOccurrence(iso: string, rule: Recurrence): string {
  if (rule === 'FREQ=DAILY') return addDays(iso, 1);
  if (rule === 'FREQ=WEEKLY') return addDays(iso, 7);
  return addMonths(iso, 1);
}

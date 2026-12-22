// Saat dilimi dönüşümleri. Etkinlikler UTC anı (timestamptz) olarak saklanır, kullanıcının profil saat dilimine göre gösterilir.

export const DEFAULT_TIME_ZONE = 'Europe/Istanbul';

export function safeTimeZone(tz?: string | null): string {
  if (!tz) return DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

interface Parts { y: number; mo: number; d: number; h: number; mi: number; s: number }

function partsAt(ms: number, tz: string): Parts {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(new Date(ms))) p[part.type] = part.value;
  return { y: Number(p.year), mo: Number(p.month), d: Number(p.day), h: Number(p.hour) % 24, mi: Number(p.minute), s: Number(p.second) };
}

function offsetMs(ms: number, tz: string): number {
  const p = partsAt(ms, tz);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" + "HH:MM" (verilen saat dilimindeki duvar saati) -> UTC milisaniye. */
export function zonedTimeToUtc(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - offsetMs(guess, tz);
  t = guess - offsetMs(t, tz);
  return t;
}

/** UTC milisaniye -> verilen saat dilimindeki tarih ve saat. */
export function utcToZoned(ms: number, tz: string): { date: string; time: string; weekday: number } {
  const p = partsAt(ms, tz);
  return {
    date: `${p.y}-${pad(p.mo)}-${pad(p.d)}`,
    time: `${pad(p.h)}:${pad(p.mi)}`,
    weekday: new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay(),
  };
}

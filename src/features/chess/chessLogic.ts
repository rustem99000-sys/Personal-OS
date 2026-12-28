import { addDays } from '../../lib/dates';
import { mondayOf } from '../calendar/calendarLogic';
import { TIME_CONTROLS } from './types';
import type { ChessGame, ChessGoal, TimeControl } from './types';

const byDateAsc = (a: ChessGame, b: ChessGame) => a.played_on.localeCompare(b.played_on) || a.created_at.localeCompare(b.created_at);

export interface RatingNow { rating: number; date: string }

/** Her oyun türü için son bilinen rating (rating girilmiş en son maç). */
export function currentRatings(games: ChessGame[]): Record<TimeControl, RatingNow | null> {
  const out: Record<TimeControl, RatingNow | null> = { rapid: null, blitz: null, bullet: null, classical: null };
  for (const g of [...games].sort(byDateAsc)) {
    if (g.rating_after !== null) out[g.time_control] = { rating: g.rating_after, date: g.played_on };
  }
  return out;
}

export interface RatingPoint { id: string; date: string; rating: number }

export function ratingSeries(games: ChessGame[], tc: TimeControl): RatingPoint[] {
  return games
    .filter((g) => g.time_control === tc && g.rating_after !== null)
    .sort(byDateAsc)
    .map((g) => ({ id: g.id, date: g.played_on, rating: g.rating_after as number }));
}

/** Her maç için, aynı oyun türündeki bir önceki rating'e göre değişim (ikisi de biliniyorsa). */
export function ratingDeltas(games: ChessGame[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const tc of TIME_CONTROLS) {
    let prev: number | null = null;
    for (const g of games.filter((x) => x.time_control === tc).sort(byDateAsc)) {
      if (g.rating_after !== null) {
        if (prev !== null) out.set(g.id, g.rating_after - prev);
        prev = g.rating_after;
      }
    }
  }
  return out;
}

export interface Record3 { total: number; wins: number; draws: number; losses: number; winRate: number | null }

export function recordOf(games: ChessGame[]): Record3 {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const g of games) {
    if (g.result === 'win') wins++;
    else if (g.result === 'draw') draws++;
    else losses++;
  }
  const total = games.length;
  return { total, wins, draws, losses, winRate: total > 0 ? Math.round((wins / total) * 100) : null };
}

/** Bugün ve bu hafta (Pzt-Paz) oynanan maçlar. `played_on` bir tarih olduğundan saat dilimi kayması yoktur. */
export function periodRecords(games: ChessGame[], today: string): { today: Record3; week: Record3 } {
  const monday = mondayOf(today);
  const sunday = addDays(monday, 6);
  return {
    today: recordOf(games.filter((g) => g.played_on === today)),
    week: recordOf(games.filter((g) => g.played_on >= monday && g.played_on <= sunday)),
  };
}

export interface DayCount { date: string; count: number }

export function dailyGameCounts(games: ChessGame[], today: string, days = 7): DayCount[] {
  const out: DayCount[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    out.push({ date, count: games.filter((g) => g.played_on === date).length });
  }
  return out;
}

export interface OpeningStat extends Record3 { name: string }

const norm = (s: string) => s.trim().toLocaleLowerCase('tr');

export function openingStats(games: ChessGame[]): OpeningStat[] {
  const groups = new Map<string, { name: string; games: ChessGame[] }>();
  for (const g of games) {
    if (!g.opening || !g.opening.trim()) continue;
    const key = norm(g.opening);
    const grp = groups.get(key);
    if (grp) grp.games.push(g);
    else groups.set(key, { name: g.opening.trim(), games: [g] });
  }
  return [...groups.values()]
    .map((grp) => ({ name: grp.name, ...recordOf(grp.games) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'tr'));
}

export interface GoalStatus {
  current: number | null;
  remaining: number | null;
  reached: boolean;
}

/** Rating hedefi için mevcut durum. Hedef rating yoksa ilerleme hesaplanmaz. */
export function goalStatus(goal: ChessGoal, ratings: Record<TimeControl, RatingNow | null>): GoalStatus {
  if (goal.target_rating === null || goal.time_control === null) return { current: null, remaining: null, reached: false };
  const current = ratings[goal.time_control]?.rating ?? null;
  if (current === null) return { current: null, remaining: null, reached: false };
  return { current, remaining: Math.max(0, goal.target_rating - current), reached: current >= goal.target_rating };
}

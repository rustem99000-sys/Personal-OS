import { TIME_CONTROLS } from './types';
import type { ChessGoalInput, Color, GameInput, GameResult, OpeningInput, TimeControl } from './types';

const RESULTS: GameResult[] = ['win', 'draw', 'loss'];
const COLORS: Color[] = ['white', 'black'];
const MAX_RATING = 5000;

function optInt(raw: string, min: number, max: number): number | null | 'err' {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : 'err';
}

export interface GameFormValues {
  timeControl: string; result: string; date: string; color: string; opponentRating: string; ratingAfter: string; opening: string; notes: string;
}
export interface GameFormErrors {
  timeControl?: string; result?: string; date?: string; color?: string; opponentRating?: string; ratingAfter?: string; opening?: string; notes?: string;
}

export function validateGameForm(v: GameFormValues): { errors: GameFormErrors; input: GameInput | null } {
  const errors: GameFormErrors = {};
  const tc = TIME_CONTROLS.find((t) => t === v.timeControl);
  const result = RESULTS.find((r) => r === v.result);
  const color = v.color === '' ? null : COLORS.find((c) => c === v.color);
  const opp = optInt(v.opponentRating, 1, MAX_RATING);
  const after = optInt(v.ratingAfter, 1, MAX_RATING);
  const opening = v.opening.trim();
  const notes = v.notes.trim();
  if (!tc) errors.timeControl = 'Oyun türünü seç.';
  if (!result) errors.result = 'Sonucu seç.';
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (color === undefined) errors.color = 'Geçersiz renk.';
  if (opp === 'err') errors.opponentRating = `Rakip rating'i 1 ile ${MAX_RATING} arasında tam sayı olmalı.`;
  if (after === 'err') errors.ratingAfter = `Rating 1 ile ${MAX_RATING} arasında tam sayı olmalı.`;
  if (opening.length > 100) errors.opening = 'Açılış adı en fazla 100 karakter olabilir.';
  if (notes.length > 5000) errors.notes = 'Not en fazla 5000 karakter olabilir.';
  if (Object.keys(errors).length > 0 || !tc || !result || color === undefined || opp === 'err' || after === 'err') return { errors, input: null };
  return {
    errors,
    input: { time_control: tc, result, played_on: v.date, color, opponent_rating: opp, rating_after: after, opening: opening || null, analysis_notes: notes || null },
  };
}

export interface GoalFormValues { timeControl: string; description: string; targetRating: string; targetDate: string }
export interface GoalFormErrors { timeControl?: string; description?: string; targetRating?: string }

export function validateChessGoalForm(v: GoalFormValues): { errors: GoalFormErrors; input: ChessGoalInput | null } {
  const errors: GoalFormErrors = {};
  const tc: TimeControl | null | undefined = v.timeControl === '' ? null : TIME_CONTROLS.find((t) => t === v.timeControl);
  const description = v.description.trim();
  const target = optInt(v.targetRating, 1, MAX_RATING);
  if (tc === undefined) errors.timeControl = 'Geçersiz oyun türü.';
  if (!description) errors.description = 'Hedef açıklaması gerekli.';
  else if (description.length > 200) errors.description = 'Açıklama en fazla 200 karakter olabilir.';
  if (target === 'err') errors.targetRating = `Hedef rating 1 ile ${MAX_RATING} arasında tam sayı olmalı.`;
  else if (target !== null && tc === null) errors.timeControl = 'Rating hedefi için oyun türünü seç.';
  if (Object.keys(errors).length > 0 || tc === undefined || target === 'err') return { errors, input: null };
  return { errors, input: { time_control: tc, description, target_rating: target, target_date: v.targetDate || null } };
}

export interface OpeningFormValues { name: string; notes: string }
export interface OpeningFormErrors { name?: string; notes?: string }

export function validateOpeningForm(v: OpeningFormValues): { errors: OpeningFormErrors; input: OpeningInput | null } {
  const errors: OpeningFormErrors = {};
  const name = v.name.trim();
  const notes = v.notes.trim();
  if (!name) errors.name = 'Açılış adı gerekli.';
  else if (name.length > 100) errors.name = 'Açılış adı en fazla 100 karakter olabilir.';
  if (notes.length > 5000) errors.notes = 'Not en fazla 5000 karakter olabilir.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return { errors, input: { name, notes: notes || null } };
}

import type { EducationGoals, ExamInput, ExamItemInput, ExamType } from './types';

/** Makul üst sınır (yazım hatalarını yakalamak için). Resmî ders başı soru sayıları sınav yılına göre değiştiğinden uygulanmaz. */
export const MAX_PER_SUBJECT = 200;

export interface ExamRowValues { correct: string; wrong: string; blank: string }
export interface ExamFormValues { type: string; name: string; date: string; notes: string; rows: Record<string, ExamRowValues> }
export interface ExamFormErrors {
  type?: string; name?: string; date?: string; notes?: string; items?: string;
  rows: Record<string, string>;
}

const TYPES: ExamType[] = ['TYT', 'AYT'];
const isCount = (n: number) => Number.isInteger(n) && n >= 0 && n <= MAX_PER_SUBJECT;
const num = (s: string) => (s.trim() === '' ? 0 : Number(s));

export function validateExamForm(
  v: ExamFormValues,
  allowedSubjectIds: string[],
): { errors: ExamFormErrors; input: Omit<ExamInput, 'id'> | null } {
  const errors: ExamFormErrors = { rows: {} };
  const type = TYPES.find((t) => t === v.type);
  const name = v.name.trim();
  const notes = v.notes.trim();
  if (!type) errors.type = 'Sınav türünü seç.';
  if (name.length > 100) errors.name = 'Ad en fazla 100 karakter olabilir.';
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (notes.length > 2000) errors.notes = 'Not en fazla 2000 karakter olabilir.';

  const items: ExamItemInput[] = [];
  for (const id of allowedSubjectIds) {
    const r = v.rows[id];
    if (!r || (r.correct.trim() === '' && r.wrong.trim() === '' && r.blank.trim() === '')) continue;
    const correct = num(r.correct);
    const wrong = num(r.wrong);
    const blank = num(r.blank);
    if (!isCount(correct) || !isCount(wrong) || !isCount(blank)) {
      errors.rows[id] = `Değerler 0 ile ${MAX_PER_SUBJECT} arasında tam sayı olmalı.`;
      continue;
    }
    items.push({ subject_id: id, correct, wrong, blank });
  }
  if (items.length === 0 && Object.keys(errors.rows).length === 0) errors.items = 'En az bir ders için sonuç gir.';

  const hasErrors = Object.keys(errors.rows).length > 0 || !!(errors.type || errors.name || errors.date || errors.notes || errors.items);
  if (hasErrors || !type) return { errors, input: null };
  return { errors, input: { exam_type: type, name: name || null, taken_on: v.date, notes: notes || null, items } };
}

export interface GoalsFormValues { daily: string; weekly: string; tyt: string; ayt: string }
export interface GoalsFormErrors { daily?: string; weekly?: string; tyt?: string; ayt?: string }

export function validateGoalsForm(v: GoalsFormValues): { errors: GoalsFormErrors; goals: EducationGoals | null } {
  const errors: GoalsFormErrors = {};
  const goals: EducationGoals = {};
  const intField = (raw: string, max: number, label: string): number | undefined | 'err' => {
    if (raw.trim() === '') return undefined;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > max) {
      errors[label as 'daily' | 'weekly'] = `1 ile ${max} arasında tam sayı gir.`;
      return 'err';
    }
    return n;
  };
  const netField = (raw: string, label: 'tyt' | 'ayt'): number | undefined | 'err' => {
    if (raw.trim() === '') return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || n > 200 || Math.round(n * 4) !== n * 4) {
      errors[label] = '0,25 adımlarıyla 0 ile 200 arasında bir değer gir.';
      return 'err';
    }
    return n;
  };
  const d = intField(v.daily, 1440, 'daily');
  const w = intField(v.weekly, 10080, 'weekly');
  const t = netField(v.tyt, 'tyt');
  const a = netField(v.ayt, 'ayt');
  if (Object.keys(errors).length > 0) return { errors, goals: null };
  if (typeof d === 'number') goals.daily_minutes = d;
  if (typeof w === 'number') goals.weekly_minutes = w;
  if (typeof t === 'number') goals.target_net_tyt = t;
  if (typeof a === 'number') goals.target_net_ayt = a;
  return { errors, goals };
}

/** Veritabanındaki jsonb değerini güvenli biçimde EducationGoals'a çevirir. */
export function parseGoals(raw: unknown): EducationGoals {
  const out: EducationGoals = {};
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  const pos = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : undefined);
  const d = pos(r.daily_minutes);
  const w = pos(r.weekly_minutes);
  const t = pos(r.target_net_tyt);
  const a = pos(r.target_net_ayt);
  if (d !== undefined) out.daily_minutes = d;
  if (w !== undefined) out.weekly_minutes = w;
  if (t !== undefined) out.target_net_tyt = t;
  if (a !== undefined) out.target_net_ayt = a;
  return out;
}

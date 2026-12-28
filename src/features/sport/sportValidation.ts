import { parseMoney } from '../../lib/money';
import type { ExerciseInput, ProgramInput, ProgramItemInput, WorkoutInput, WorkoutSetInput } from './types';

const MAX_WEIGHT_H = 999999; // numeric(6,2): 9999,99 kg

/** "62,5" -> 6250 (yüzde bir kg). Geçersizse null. */
export function parseKg(raw: string): number | null {
  const h = parseMoney(raw);
  return h !== null && h <= MAX_WEIGHT_H ? h : null;
}

export interface ExerciseFormValues { name: string; muscle: string; notes: string }
export interface ExerciseFormErrors { name?: string; muscle?: string; notes?: string }

export function validateExerciseForm(v: ExerciseFormValues): { errors: ExerciseFormErrors; input: ExerciseInput | null } {
  const errors: ExerciseFormErrors = {};
  const name = v.name.trim();
  const muscle = v.muscle.trim();
  const notes = v.notes.trim();
  if (!name) errors.name = 'Egzersiz adı gerekli.';
  else if (name.length > 100) errors.name = 'Egzersiz adı en fazla 100 karakter olabilir.';
  if (muscle.length > 50) errors.muscle = 'Kas grubu en fazla 50 karakter olabilir.';
  if (notes.length > 500) errors.notes = 'Not en fazla 500 karakter olabilir.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return { errors, input: { name, muscle_group: muscle || null, notes: notes || null } };
}

export interface ProgramFormValues { name: string; restDays: number[]; notes: string }
export interface ProgramFormErrors { name?: string; restDays?: string; notes?: string }

/** `daysWithItems`: programda egzersiz bulunan günler (dinlenme günü olarak işaretlenemez). */
export function validateProgramForm(v: ProgramFormValues, daysWithItems: number[] = []): { errors: ProgramFormErrors; input: ProgramInput | null } {
  const errors: ProgramFormErrors = {};
  const name = v.name.trim();
  const notes = v.notes.trim();
  const rest = [...new Set(v.restDays)].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).sort((a, b) => a - b);
  if (!name) errors.name = 'Program adı gerekli.';
  else if (name.length > 100) errors.name = 'Program adı en fazla 100 karakter olabilir.';
  if (notes.length > 1000) errors.notes = 'Not en fazla 1000 karakter olabilir.';
  if (rest.some((d) => daysWithItems.includes(d))) errors.restDays = 'Egzersiz eklenmiş bir gün dinlenme günü yapılamaz. Önce o günün egzersizlerini kaldır.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return { errors, input: { name, rest_days: rest, notes: notes || null } };
}

export interface ItemFormValues { exerciseId: string; weekday: string; sets: string; reps: string }
export interface ItemFormErrors { exerciseId?: string; weekday?: string; sets?: string; reps?: string }

export function validateItemForm(v: ItemFormValues, programId: string, restDays: number[]): { errors: ItemFormErrors; input: ProgramItemInput | null } {
  const errors: ItemFormErrors = {};
  const weekday = Number(v.weekday);
  const sets = v.sets.trim() === '' ? null : Number(v.sets);
  const reps = v.reps.trim() === '' ? null : Number(v.reps);
  if (!v.exerciseId) errors.exerciseId = 'Egzersiz seç.';
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) errors.weekday = 'Gün seç.';
  else if (restDays.includes(weekday)) errors.weekday = 'Bu gün dinlenme günü olarak işaretli.';
  if (sets !== null && (!Number.isInteger(sets) || sets < 1 || sets > 100)) errors.sets = 'Set sayısı 1 ile 100 arasında tam sayı olmalı.';
  if (reps !== null && (!Number.isInteger(reps) || reps < 1 || reps > 1000)) errors.reps = 'Tekrar sayısı 1 ile 1000 arasında tam sayı olmalı.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return { errors, input: { program_id: programId, exercise_id: v.exerciseId, weekday, target_sets: sets, target_reps: reps } };
}

export interface SetRowValues { reps: string; weight: string }
export interface BlockValues { exerciseId: string; sets: SetRowValues[] }
export interface WorkoutFormValues {
  date: string; name: string; programId: string; duration: string; completed: boolean; notes: string; blocks: BlockValues[];
}
export interface WorkoutFormErrors {
  date?: string; name?: string; duration?: string; notes?: string; sets?: string;
  /** blok sırası -> hata */
  blocks: Record<number, string>;
}

const MAX_SETS = 100;

export function validateWorkoutForm(v: WorkoutFormValues): { errors: WorkoutFormErrors; input: Omit<WorkoutInput, 'id'> | null } {
  const errors: WorkoutFormErrors = { blocks: {} };
  const name = v.name.trim();
  const notes = v.notes.trim();
  const duration = v.duration.trim() === '' ? null : Number(v.duration);
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (name.length > 100) errors.name = 'Ad en fazla 100 karakter olabilir.';
  if (notes.length > 2000) errors.notes = 'Not en fazla 2000 karakter olabilir.';
  if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) errors.duration = 'Süre 1 ile 1440 dakika arasında tam sayı olmalı.';

  const sets: WorkoutSetInput[] = [];
  const seen = new Set<string>();
  v.blocks.forEach((block, bi) => {
    const filled = block.sets.filter((s) => s.reps.trim() !== '' || s.weight.trim() !== '');
    if (!block.exerciseId) {
      if (filled.length > 0) errors.blocks[bi] = 'Egzersiz seç.';
      return;
    }
    if (seen.has(block.exerciseId)) {
      errors.blocks[bi] = 'Bu egzersiz bu antrenmanda zaten var. Setlerini tek blokta topla.';
      return;
    }
    seen.add(block.exerciseId);
    if (filled.length > MAX_SETS) {
      errors.blocks[bi] = `Bir egzersizde en fazla ${MAX_SETS} set olabilir.`;
      return;
    }
    const rows: WorkoutSetInput[] = [];
    for (const s of filled) {
      const reps = s.reps.trim() === '' ? null : Number(s.reps);
      const weightH = s.weight.trim() === '' ? null : parseKg(s.weight);
      if (reps !== null && (!Number.isInteger(reps) || reps < 0 || reps > 1000)) {
        errors.blocks[bi] = 'Tekrar 0 ile 1000 arasında tam sayı olmalı.';
        return;
      }
      if (s.weight.trim() !== '' && weightH === null) {
        errors.blocks[bi] = 'Ağırlığı kg olarak yaz (ör. 62,5). En fazla 9999,99.';
        return;
      }
      rows.push({ exercise_id: block.exerciseId, set_number: rows.length + 1, reps, weightH });
    }
    sets.push(...rows);
  });
  if (Object.keys(errors.blocks).length === 0 && v.completed && sets.length === 0) {
    errors.sets = 'Tamamlanan bir antrenmanda en az bir set olmalı. Set girmeden kaydetmek için "Tamamlandı" işaretini kaldır.';
  }
  const hasErrors = Object.keys(errors.blocks).length > 0 || !!(errors.date || errors.name || errors.duration || errors.notes || errors.sets);
  if (hasErrors) return { errors, input: null };
  return {
    errors,
    input: { program_id: v.programId || null, name: name || null, performed_on: v.date, duration_minutes: duration, completed: v.completed, notes: notes || null, sets },
  };
}

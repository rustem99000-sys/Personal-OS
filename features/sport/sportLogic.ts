import { addDays } from '../../lib/dates';
import { mondayOf } from '../calendar/calendarLogic';
import { isoWeekday } from '../habits/habitLogic';
import type { Program, ProgramItem, Workout, WorkoutSet } from './types';

/** 6050 -> "60,5 kg" */
export function formatKg(hundredths: number): string {
  return `${(hundredths / 100).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} kg`;
}

/** Hacim (tekrar × ağırlık), yüzde bir kg cinsinden. Ağırlıksız set hacme 0 katkı yapar. */
export function setVolumeH(reps: number | null, weightH: number | null): number {
  return (reps ?? 0) * (weightH ?? 0);
}

export interface WorkoutRow {
  workout: Workout;
  sets: WorkoutSet[];
  exerciseIds: string[];
  setCount: number;
  repCount: number;
  volumeH: number;
  completed: boolean;
}

/** En yeni antrenman başta. */
export function buildWorkoutRows(workouts: Workout[], sets: WorkoutSet[]): WorkoutRow[] {
  const byWorkout = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    const list = byWorkout.get(s.workout_id);
    if (list) list.push(s);
    else byWorkout.set(s.workout_id, [s]);
  }
  return workouts
    .map((workout) => {
      const list = (byWorkout.get(workout.id) ?? []).sort((a, b) => a.set_number - b.set_number);
      const exerciseIds: string[] = [];
      let reps = 0;
      let volume = 0;
      for (const s of list) {
        if (!exerciseIds.includes(s.exercise_id)) exerciseIds.push(s.exercise_id);
        reps += s.reps ?? 0;
        volume += setVolumeH(s.reps, s.weightH);
      }
      return { workout, sets: list, exerciseIds, setCount: list.length, repCount: reps, volumeH: volume, completed: workout.completed_at !== null };
    })
    .sort((a, b) => b.workout.performed_on.localeCompare(a.workout.performed_on) || b.workout.created_at.localeCompare(a.workout.created_at));
}

export interface ExercisePoint {
  workoutId: string;
  date: string;
  sets: number;
  maxWeightH: number | null;
  maxReps: number;
  volumeH: number;
}

/** Egzersizin tamamlanan antrenmanlardaki geçmişi, eskiden yeniye. */
export function exerciseHistory(exerciseId: string, rows: WorkoutRow[]): ExercisePoint[] {
  const out: ExercisePoint[] = [];
  for (const r of rows) {
    if (!r.completed) continue;
    const mine = r.sets.filter((s) => s.exercise_id === exerciseId);
    if (mine.length === 0) continue;
    let maxW: number | null = null;
    let maxReps = 0;
    let volume = 0;
    for (const s of mine) {
      if (s.weightH !== null && (maxW === null || s.weightH > maxW)) maxW = s.weightH;
      if ((s.reps ?? 0) > maxReps) maxReps = s.reps ?? 0;
      volume += setVolumeH(s.reps, s.weightH);
    }
    out.push({ workoutId: r.workout.id, date: r.workout.performed_on, sets: mine.length, maxWeightH: maxW, maxReps, volumeH: volume });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface PersonalBests {
  maxWeightH: number | null;
  maxWeightDate: string | null;
  maxReps: number;
  maxRepsDate: string | null;
  maxVolumeH: number;
  maxVolumeDate: string | null;
}

export function personalBests(points: ExercisePoint[]): PersonalBests | null {
  if (points.length === 0) return null;
  const best: PersonalBests = { maxWeightH: null, maxWeightDate: null, maxReps: 0, maxRepsDate: null, maxVolumeH: 0, maxVolumeDate: null };
  for (const p of points) {
    if (p.maxWeightH !== null && (best.maxWeightH === null || p.maxWeightH > best.maxWeightH)) {
      best.maxWeightH = p.maxWeightH;
      best.maxWeightDate = p.date;
    }
    if (p.maxReps > best.maxReps) {
      best.maxReps = p.maxReps;
      best.maxRepsDate = p.date;
    }
    if (p.volumeH > best.maxVolumeH) {
      best.maxVolumeH = p.volumeH;
      best.maxVolumeDate = p.date;
    }
  }
  return best;
}

export interface WeekStat { weekStart: string; count: number; minutes: number }

/** Son `weeks` haftada (Pzt-Paz) tamamlanan antrenman sayısı ve süresi; eskiden yeniye. */
export function weeklyStats(rows: WorkoutRow[], today: string, weeks = 8): WeekStat[] {
  const out: WeekStat[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = addDays(mondayOf(today), -7 * i);
    const we = addDays(ws, 6);
    let count = 0;
    let minutes = 0;
    for (const r of rows) {
      if (!r.completed) continue;
      const d = r.workout.performed_on;
      if (d >= ws && d <= we) {
        count++;
        minutes += r.workout.duration_minutes ?? 0;
      }
    }
    out.push({ weekStart: ws, count, minutes });
  }
  return out;
}

export function weekdayOf(date: string): number {
  return isoWeekday(date);
}

export function planForDay(program: Program, items: ProgramItem[], weekday: number): { rest: boolean; items: ProgramItem[] } {
  return {
    rest: program.rest_days.includes(weekday),
    items: items.filter((i) => i.program_id === program.id && i.weekday === weekday).sort((a, b) => a.position - b.position),
  };
}

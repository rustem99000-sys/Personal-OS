import { fetchAllPages } from '../../lib/paging';
import { toCents } from '../../lib/money';
import { supabase } from '../../lib/supabase';
import type {
  Exercise, ExerciseInput, Program, ProgramInput, ProgramItem, ProgramItemInput, Workout, WorkoutInput, WorkoutSet,
} from './types';

const EX = 'id, user_id, name, muscle_group, notes';
const PR = 'id, user_id, name, rest_days, notes, archived_at, created_at';
const PI = 'id, program_id, user_id, exercise_id, weekday, target_sets, target_reps, position';
const WO = 'id, user_id, program_id, name, performed_on, duration_minutes, completed_at, notes, created_at';
const WS = 'workout_id, exercise_id, set_number, reps, weight_kg';

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapSet = (r: any): WorkoutSet => ({
  workout_id: r.workout_id, exercise_id: r.exercise_id, set_number: r.set_number, reps: r.reps,
  weightH: r.weight_kg === null || r.weight_kg === undefined ? null : toCents(r.weight_kg),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function listExercises(): Promise<Exercise[]> {
  return fetchAllPages<Exercise>((from, to) =>
    supabase.from('exercises').select(EX).order('name', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createExercise(userId: string, input: ExerciseInput): Promise<Exercise> {
  const { data, error } = await supabase.from('exercises').insert({ ...input, user_id: userId }).select(EX).single();
  if (error) throw error;
  return data as Exercise;
}

export async function updateExercise(id: string, input: ExerciseInput): Promise<Exercise> {
  const { data, error } = await supabase.from('exercises').update(input).eq('id', id).select(EX).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Egzersiz bulunamadı.');
  return data as Exercise;
}

export async function deleteExercise(id: string): Promise<void> {
  const { data, error } = await supabase.from('exercises').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Egzersiz bulunamadı.');
}

export async function listPrograms(): Promise<Program[]> {
  return fetchAllPages<Program>((from, to) =>
    supabase.from('workout_programs').select(PR).order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createProgram(userId: string, input: ProgramInput): Promise<Program> {
  const { data, error } = await supabase.from('workout_programs').insert({ ...input, user_id: userId }).select(PR).single();
  if (error) throw error;
  return data as Program;
}

export async function updateProgram(id: string, input: ProgramInput): Promise<Program> {
  const { data, error } = await supabase.from('workout_programs').update(input).eq('id', id).select(PR).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Program bulunamadı.');
  return data as Program;
}

export async function setProgramArchived(id: string, archived: boolean): Promise<Program> {
  const { data, error } = await supabase
    .from('workout_programs')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', id)
    .select(PR)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Program bulunamadı.');
  return data as Program;
}

export async function deleteProgram(id: string): Promise<void> {
  const { data, error } = await supabase.from('workout_programs').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Program bulunamadı.');
}

export async function listItems(): Promise<ProgramItem[]> {
  return fetchAllPages<ProgramItem>((from, to) =>
    supabase.from('program_items').select(PI).order('weekday', { ascending: true }).order('position', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createItem(userId: string, input: ProgramItemInput, position: number): Promise<ProgramItem> {
  const { data, error } = await supabase.from('program_items').insert({ ...input, position, user_id: userId }).select(PI).single();
  if (error) throw error;
  return data as ProgramItem;
}

export async function deleteItem(id: string): Promise<void> {
  const { data, error } = await supabase.from('program_items').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Program öğesi bulunamadı.');
}

export async function listWorkouts(): Promise<Workout[]> {
  return fetchAllPages<Workout>((from, to) =>
    supabase.from('workouts').select(WO).order('performed_on', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function listSets(): Promise<WorkoutSet[]> {
  const rows = await fetchAllPages<unknown>((from, to) =>
    supabase.from('workout_sets').select(WS).order('workout_id', { ascending: true }).order('exercise_id', { ascending: true }).order('set_number', { ascending: true }).range(from, to),
  );
  return rows.map(mapSet);
}

/** Antrenman ve setleri veritabanında tek işlemde (atomik) kaydedilir. */
export async function saveWorkout(input: WorkoutInput): Promise<string> {
  const { data, error } = await supabase.rpc('save_workout', {
    p_workout_id: input.id,
    p_program_id: input.program_id,
    p_name: input.name,
    p_performed_on: input.performed_on,
    p_duration: input.duration_minutes,
    p_completed: input.completed,
    p_notes: input.notes,
    p_sets: input.sets.map((s) => ({
      exercise_id: s.exercise_id,
      set_number: s.set_number,
      reps: s.reps,
      weight_kg: s.weightH === null ? null : s.weightH / 100,
    })),
  });
  if (error) throw error;
  return data as string;
}

export async function setWorkoutCompleted(id: string, completed: boolean): Promise<Workout> {
  const { data, error } = await supabase
    .from('workouts')
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq('id', id)
    .select(WO)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Antrenman bulunamadı.');
  return data as Workout;
}

export async function deleteWorkout(id: string): Promise<void> {
  const { data, error } = await supabase.from('workouts').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Antrenman bulunamadı.');
}

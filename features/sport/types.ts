export interface Exercise { id: string; user_id: string; name: string; muscle_group: string | null; notes: string | null }
export interface ExerciseInput { name: string; muscle_group: string | null; notes: string | null }

export interface Program {
  id: string;
  user_id: string;
  name: string;
  /** 1 = Pazartesi ... 7 = Pazar */
  rest_days: number[];
  notes: string | null;
  archived_at: string | null;
  created_at: string;
}
export interface ProgramInput { name: string; rest_days: number[]; notes: string | null }

export interface ProgramItem {
  id: string;
  program_id: string;
  user_id: string;
  exercise_id: string;
  weekday: number;
  target_sets: number | null;
  target_reps: number | null;
  position: number;
}
export interface ProgramItemInput {
  program_id: string;
  exercise_id: string;
  weekday: number;
  target_sets: number | null;
  target_reps: number | null;
}

export interface Workout {
  id: string;
  user_id: string;
  program_id: string | null;
  name: string | null;
  performed_on: string;
  duration_minutes: number | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

/** Ağırlık yüzde bir kg (tam sayı) olarak tutulur: 60,5 kg -> 6050. */
export interface WorkoutSet {
  workout_id: string;
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weightH: number | null;
}

export interface WorkoutSetInput { exercise_id: string; set_number: number; reps: number | null; weightH: number | null }

export interface WorkoutInput {
  id: string | null;
  program_id: string | null;
  name: string | null;
  performed_on: string;
  duration_minutes: number | null;
  completed: boolean;
  notes: string | null;
  sets: WorkoutSetInput[];
}

export const WEEKDAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

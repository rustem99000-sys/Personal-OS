import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './sportRepository';
import type {
  Exercise, ExerciseInput, Program, ProgramInput, ProgramItem, ProgramItemInput, Workout, WorkoutInput, WorkoutSet,
} from './types';

export function useSport() {
  const { user } = useAuth();
  const userId = user?.id;
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [items, setItems] = useState<ProgramItem[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [e, p, i, w, s] = await Promise.all([
        repo.listExercises(), repo.listPrograms(), repo.listItems(), repo.listWorkouts(), repo.listSets(),
      ]);
      setExercises(e);
      setPrograms(p);
      setItems(i);
      setWorkouts(w);
      setSets(s);
    } catch (err) {
      setError(dataErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  function requireUser(): string {
    if (!userId) throw new Error('Oturum yok.');
    return userId;
  }

  const addExercise = useCallback(
    async (input: ExerciseInput) => {
      const created = await repo.createExercise(requireUser(), input);
      setExercises((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'tr')));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editExercise = useCallback(async (id: string, input: ExerciseInput) => {
    const updated = await repo.updateExercise(id, input);
    setExercises((prev) => prev.map((e) => (e.id === id ? updated : e)).sort((a, b) => a.name.localeCompare(b.name, 'tr')));
  }, []);

  const removeExercise = useCallback(async (id: string) => {
    await repo.deleteExercise(id);
    setExercises((prev) => prev.filter((e) => e.id !== id));
    setItems((prev) => prev.filter((i) => i.exercise_id !== id));
    setSets((prev) => prev.filter((s) => s.exercise_id !== id));
  }, []);

  const addProgram = useCallback(
    async (input: ProgramInput) => {
      const created = await repo.createProgram(requireUser(), input);
      setPrograms((prev) => [...prev, created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editProgram = useCallback(async (id: string, input: ProgramInput) => {
    const updated = await repo.updateProgram(id, input);
    setPrograms((prev) => prev.map((p) => (p.id === id ? updated : p)));
  }, []);

  const archiveProgram = useCallback(async (id: string, archived: boolean) => {
    const updated = await repo.setProgramArchived(id, archived);
    setPrograms((prev) => prev.map((p) => (p.id === id ? updated : p)));
  }, []);

  const removeProgram = useCallback(async (id: string) => {
    await repo.deleteProgram(id);
    setPrograms((prev) => prev.filter((p) => p.id !== id));
    setItems((prev) => prev.filter((i) => i.program_id !== id));
    setWorkouts((prev) => prev.map((w) => (w.program_id === id ? { ...w, program_id: null } : w)));
  }, []);

  const addItem = useCallback(
    async (input: ProgramItemInput) => {
      const same = items.filter((i) => i.program_id === input.program_id && i.weekday === input.weekday);
      const position = same.length ? Math.max(...same.map((i) => i.position)) + 1 : 0;
      const created = await repo.createItem(requireUser(), input, position);
      setItems((prev) => [...prev, created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, items],
  );

  const removeItem = useCallback(async (id: string) => {
    await repo.deleteItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const saveWorkout = useCallback(async (input: WorkoutInput) => {
    await repo.saveWorkout(input);
    const [w, s] = await Promise.all([repo.listWorkouts(), repo.listSets()]);
    setWorkouts(w);
    setSets(s);
  }, []);

  const toggleCompleted = useCallback(async (id: string, completed: boolean) => {
    const updated = await repo.setWorkoutCompleted(id, completed);
    setWorkouts((prev) => prev.map((w) => (w.id === id ? updated : w)));
  }, []);

  const removeWorkout = useCallback(async (id: string) => {
    await repo.deleteWorkout(id);
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    setSets((prev) => prev.filter((s) => s.workout_id !== id));
  }, []);

  return {
    exercises, programs, items, workouts, sets, loading, error, reload: load,
    addExercise, editExercise, removeExercise, addProgram, editProgram, archiveProgram, removeProgram,
    addItem, removeItem, saveWorkout, toggleCompleted, removeWorkout,
  };
}

export type SportApi = ReturnType<typeof useSport>;

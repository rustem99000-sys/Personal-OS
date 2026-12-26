import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './habitRepository';
import type { Habit, HabitInput, HabitLog } from './types';

export function useHabits() {
  const { user } = useAuth();
  const userId = user?.id;
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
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
      const [h, l] = await Promise.all([repo.listHabits(), repo.listLogs()]);
      setHabits(h);
      setLogs(l);
    } catch (e) {
      setError(dataErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (input: HabitInput) => {
      if (!userId) throw new Error('Oturum yok.');
      const created = await repo.createHabit(userId, input);
      setHabits((prev) => [...prev, created]);
    },
    [userId],
  );

  const update = useCallback(async (id: string, input: HabitInput) => {
    const updated = await repo.updateHabit(id, input);
    setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)));
  }, []);

  const setArchived = useCallback(async (id: string, archived: boolean) => {
    const updated = await repo.setHabitArchived(id, archived);
    setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)));
  }, []);

  const remove = useCallback(async (id: string) => {
    await repo.deleteHabit(id);
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setLogs((prev) => prev.filter((l) => l.habit_id !== id));
  }, []);

  const toggleLog = useCallback(
    async (habitId: string, date: string, today: string) => {
      if (!userId) throw new Error('Oturum yok.');
      if (date > today) throw new Error('Gelecekteki bir gün işaretlenemez.');
      const exists = logs.some((l) => l.habit_id === habitId && l.log_date === date);
      if (exists) {
        await repo.removeLog(habitId, date);
        setLogs((prev) => prev.filter((l) => !(l.habit_id === habitId && l.log_date === date)));
      } else {
        await repo.addLog(userId, habitId, date);
        setLogs((prev) => (prev.some((l) => l.habit_id === habitId && l.log_date === date) ? prev : [...prev, { habit_id: habitId, log_date: date }]));
      }
    },
    [userId, logs],
  );

  return { habits, logs, loading, error, reload: load, create, update, setArchived, remove, toggleLog };
}

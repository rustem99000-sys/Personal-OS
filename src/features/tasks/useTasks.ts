import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import * as repo from './taskRepository';
import { nextRecurringDates } from './taskFilters';
import { taskToInput } from './types';
import type { Subtask, Task, TaskInput } from './types';

export interface ToggleResult {
  /** Tekrarlayan görevin sonraki kopyası oluşturulmaya çalışıldı ve başarısız oldu. */
  recurrenceFailed: boolean;
  /** Tekrarlayan görevin sonraki kopyası oluşturuldu. */
  recurrenceCreated: boolean;
}

export function useTasks() {
  const { user } = useAuth();
  const userId = user?.id;
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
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
      const [t, s] = await Promise.all([repo.listTasks(), repo.listSubtasks()]);
      setTasks(t);
      setSubtasks(s);
    } catch (e) {
      setError(dataErrorMessage(e));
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

  const create = useCallback(
    async (input: TaskInput) => {
      const created = await repo.createTask(requireUser(), input);
      setTasks((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const update = useCallback(async (id: string, input: TaskInput) => {
    const updated = await repo.updateTask(id, input);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }, []);

  const remove = useCallback(async (id: string) => {
    await repo.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setSubtasks((prev) => prev.filter((s) => s.task_id !== id));
  }, []);

  const toggleComplete = useCallback(
    async (task: Task, today: string): Promise<ToggleResult> => {
      const completing = task.completed_at === null;
      const updated = await repo.setTaskCompleted(task.id, completing);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      const result: ToggleResult = { recurrenceFailed: false, recurrenceCreated: false };
      if (completing) {
        const next = nextRecurringDates(task, today);
        if (next) {
          try {
            const created = await repo.createTask(requireUser(), {
              ...taskToInput(task),
              start_date: next.start,
              due_date: next.due,
            });
            setTasks((prev) => [created, ...prev]);
            result.recurrenceCreated = true;
          } catch {
            result.recurrenceFailed = true;
          }
        }
      }
      return result;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const addSubtask = useCallback(
    async (taskId: string, title: string) => {
      const existing = subtasks.filter((s) => s.task_id === taskId);
      const position = existing.length ? Math.max(...existing.map((s) => s.position)) + 1 : 0;
      const created = await repo.addSubtask(requireUser(), taskId, title, position);
      setSubtasks((prev) => [...prev, created]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, subtasks],
  );

  const toggleSubtask = useCallback(async (sub: Subtask) => {
    const updated = await repo.setSubtaskCompleted(sub.id, sub.completed_at === null);
    setSubtasks((prev) => prev.map((s) => (s.id === sub.id ? updated : s)));
  }, []);

  const removeSubtask = useCallback(async (id: string) => {
    await repo.deleteSubtask(id);
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return { tasks, subtasks, loading, error, reload: load, create, update, remove, toggleComplete, addSubtask, toggleSubtask, removeSubtask };
}

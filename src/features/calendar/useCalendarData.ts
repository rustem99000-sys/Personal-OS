import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import { listTasks } from '../tasks/taskRepository';
import type { Task } from '../tasks/types';
import * as repo from './eventRepository';
import type { CalendarEvent, EventInput } from './types';

export function useCalendarData() {
  const { user } = useAuth();
  const userId = user?.id;
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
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
      const [e, t] = await Promise.all([repo.listEvents(), listTasks()]);
      setEvents(e);
      setTasks(t);
    } catch (err) {
      setError(dataErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (input: EventInput) => {
      if (!userId) throw new Error('Oturum yok.');
      const created = await repo.createEvent(userId, input);
      setEvents((prev) => [...prev, created]);
    },
    [userId],
  );

  const update = useCallback(async (id: string, input: EventInput) => {
    const updated = await repo.updateEvent(id, input);
    setEvents((prev) => prev.map((e) => (e.id === id ? updated : e)));
  }, []);

  const remove = useCallback(async (id: string) => {
    await repo.deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return { events, tasks, loading, error, reload: load, create, update, remove };
}

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import { listProjects } from '../goals/goalRepository';
import type { Project } from '../goals/types';
import { listTasks } from '../tasks/taskRepository';
import type { Task } from '../tasks/types';
import { sortEntries, sortNotes } from './noteLogic';
import * as repo from './noteRepository';
import type { JournalEntry, JournalInput, Note, NoteInput } from './types';

export function useNotes() {
  const { user } = useAuth();
  const userId = user?.id;
  const [notes, setNotes] = useState<Note[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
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
      const [n, e, t, p] = await Promise.all([repo.listNotes(), repo.listEntries(), listTasks(), listProjects()]);
      setNotes(n);
      setEntries(e);
      setTasks(t);
      setProjects(p);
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

  const addNote = useCallback(
    async (input: NoteInput) => {
      const created = await repo.createNote(requireUser(), input);
      setNotes((prev) => sortNotes([created, ...prev]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editNote = useCallback(async (id: string, input: Partial<NoteInput>) => {
    const updated = await repo.updateNote(id, input);
    setNotes((prev) => sortNotes(prev.map((n) => (n.id === id ? updated : n))));
  }, []);

  const removeNote = useCallback(async (id: string) => {
    await repo.deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addEntry = useCallback(
    async (input: JournalInput) => {
      const created = await repo.createEntry(requireUser(), input);
      setEntries((prev) => sortEntries([created, ...prev]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editEntry = useCallback(async (id: string, input: JournalInput) => {
    const updated = await repo.updateEntry(id, input);
    setEntries((prev) => sortEntries(prev.map((e) => (e.id === id ? updated : e))));
  }, []);

  const removeEntry = useCallback(async (id: string) => {
    await repo.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return { notes, entries, tasks, projects, loading, error, reload: load, addNote, editNote, removeNote, addEntry, editEntry, removeEntry };
}

export type NotesApi = ReturnType<typeof useNotes>;

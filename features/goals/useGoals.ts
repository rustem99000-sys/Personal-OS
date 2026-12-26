import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import { listTasks } from '../tasks/taskRepository';
import type { Task } from '../tasks/types';
import { descendantIds } from './goalLogic';
import * as repo from './goalRepository';
import type { Goal, GoalInput, Project, ProjectInput } from './types';

export function useGoals() {
  const { user } = useAuth();
  const userId = user?.id;
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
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
      const [p, g, t] = await Promise.all([repo.listProjects(), repo.listGoals(), listTasks()]);
      setProjects(p);
      setGoals(g);
      setTasks(t);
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

  const addProject = useCallback(
    async (input: ProjectInput) => {
      const created = await repo.createProject(requireUser(), input, input.status === 'completed' ? new Date().toISOString() : null);
      setProjects((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editProject = useCallback(
    async (id: string, input: ProjectInput) => {
      const existing = projects.find((p) => p.id === id);
      const completedAt = input.status === 'completed' ? existing?.completed_at ?? new Date().toISOString() : null;
      const updated = await repo.updateProject(id, input, completedAt);
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    },
    [projects],
  );

  const removeProject = useCallback(async (id: string) => {
    await repo.deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setGoals((prev) => prev.map((g) => (g.project_id === id ? { ...g, project_id: null } : g)));
    setTasks((prev) => prev.map((t) => (t.project_id === id ? { ...t, project_id: null } : t)));
  }, []);

  const addGoal = useCallback(
    async (input: GoalInput) => {
      const created = await repo.createGoal(requireUser(), input, input.completed ? new Date().toISOString() : null);
      setGoals((prev) => [created, ...prev]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  const editGoal = useCallback(
    async (id: string, input: GoalInput) => {
      const existing = goals.find((g) => g.id === id);
      const completedAt = input.completed ? existing?.completed_at ?? new Date().toISOString() : null;
      const updated = await repo.updateGoal(id, input, completedAt);
      setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    },
    [goals],
  );

  const toggleGoal = useCallback(async (id: string, completed: boolean) => {
    const updated = await repo.setGoalCompleted(id, completed ? new Date().toISOString() : null);
    setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
  }, []);

  /** Alt hedefler de silinir (veritabanında zincirleme). Görevlerin hedef bağlantısı kalkar. */
  const removeGoal = useCallback(
    async (id: string) => {
      const gone = descendantIds(goals, id);
      gone.add(id);
      await repo.deleteGoal(id);
      setGoals((prev) => prev.filter((g) => !gone.has(g.id)));
      setTasks((prev) => prev.map((t) => (t.goal_id !== null && gone.has(t.goal_id) ? { ...t, goal_id: null } : t)));
    },
    [goals],
  );

  return { projects, goals, tasks, loading, error, reload: load, addProject, editProject, removeProject, addGoal, editGoal, toggleGoal, removeGoal };
}

export type GoalsApi = ReturnType<typeof useGoals>;

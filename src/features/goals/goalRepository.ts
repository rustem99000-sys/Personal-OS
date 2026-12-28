import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import type { Goal, GoalInput, Project, ProjectInput } from './types';

const PROJECT = 'id, user_id, name, description, status, priority, start_date, end_date, notes, completed_at, created_at';
const GOAL = 'id, user_id, parent_goal_id, project_id, title, category, horizon, start_date, end_date, progress_percent, completed_at, created_at';

export async function listProjects(): Promise<Project[]> {
  return fetchAllPages<Project>((from, to) =>
    supabase.from('projects').select(PROJECT).order('created_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createProject(userId: string, input: ProjectInput, completedAt: string | null): Promise<Project> {
  const { data, error } = await supabase.from('projects').insert({ ...input, completed_at: completedAt, user_id: userId }).select(PROJECT).single();
  if (error) throw error;
  return data as Project;
}

export async function updateProject(id: string, input: ProjectInput, completedAt: string | null): Promise<Project> {
  const { data, error } = await supabase.from('projects').update({ ...input, completed_at: completedAt }).eq('id', id).select(PROJECT).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Proje bulunamadı.');
  return data as Project;
}

export async function deleteProject(id: string): Promise<void> {
  const { data, error } = await supabase.from('projects').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Proje bulunamadı.');
}

export async function listGoals(): Promise<Goal[]> {
  return fetchAllPages<Goal>((from, to) =>
    supabase.from('goals').select(GOAL).order('created_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

const goalPayload = (i: GoalInput, completedAt: string | null) => ({
  parent_goal_id: i.parent_goal_id, project_id: i.project_id, title: i.title, category: i.category, horizon: i.horizon,
  start_date: i.start_date, end_date: i.end_date, progress_percent: i.progress_percent, completed_at: completedAt,
});

export async function createGoal(userId: string, input: GoalInput, completedAt: string | null): Promise<Goal> {
  const { data, error } = await supabase.from('goals').insert({ ...goalPayload(input, completedAt), user_id: userId }).select(GOAL).single();
  if (error) throw error;
  return data as Goal;
}

export async function updateGoal(id: string, input: GoalInput, completedAt: string | null): Promise<Goal> {
  const { data, error } = await supabase.from('goals').update(goalPayload(input, completedAt)).eq('id', id).select(GOAL).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Hedef bulunamadı.');
  return data as Goal;
}

export async function setGoalCompleted(id: string, completedAt: string | null): Promise<Goal> {
  const { data, error } = await supabase.from('goals').update({ completed_at: completedAt }).eq('id', id).select(GOAL).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Hedef bulunamadı.');
  return data as Goal;
}

export async function deleteGoal(id: string): Promise<void> {
  const { data, error } = await supabase.from('goals').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Hedef bulunamadı.');
}

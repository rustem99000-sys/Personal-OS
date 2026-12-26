import { fetchAllPages } from '../../lib/paging';
import { supabase } from '../../lib/supabase';
import type { Subtask, Task, TaskInput } from './types';

const TASK_COLUMNS =
  'id, user_id, title, description, category, priority, tags, start_date, due_date, recurrence_rule, goal_id, project_id, completed_at, created_at, updated_at';
const SUBTASK_COLUMNS = 'id, task_id, user_id, title, completed_at, position';

export async function listTasks(): Promise<Task[]> {
  return fetchAllPages<Task>((from, to) =>
    supabase.from('tasks').select(TASK_COLUMNS).order('created_at', { ascending: false }).order('id', { ascending: true }).range(from, to),
  );
}

export async function createTask(userId: string, input: TaskInput): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert({ ...input, user_id: userId })
    .select(TASK_COLUMNS)
    .single();
  if (error) throw error;
  return data as Task;
}

export async function updateTask(id: string, input: TaskInput): Promise<Task> {
  const { data, error } = await supabase.from('tasks').update(input).eq('id', id).select(TASK_COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Görev bulunamadı.');
  return data as Task;
}

export async function setTaskCompleted(id: string, completed: boolean): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq('id', id)
    .select(TASK_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Görev bulunamadı.');
  return data as Task;
}

export async function deleteTask(id: string): Promise<void> {
  const { data, error } = await supabase.from('tasks').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Görev bulunamadı.');
}

export async function listSubtasks(): Promise<Subtask[]> {
  return fetchAllPages<Subtask>((from, to) =>
    supabase.from('subtasks').select(SUBTASK_COLUMNS).order('position', { ascending: true }).order('id', { ascending: true }).range(from, to),
  );
}

export async function addSubtask(userId: string, taskId: string, title: string, position: number): Promise<Subtask> {
  const { data, error } = await supabase
    .from('subtasks')
    .insert({ user_id: userId, task_id: taskId, title, position })
    .select(SUBTASK_COLUMNS)
    .single();
  if (error) throw error;
  return data as Subtask;
}

export async function setSubtaskCompleted(id: string, completed: boolean): Promise<Subtask> {
  const { data, error } = await supabase
    .from('subtasks')
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq('id', id)
    .select(SUBTASK_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Alt görev bulunamadı.');
  return data as Subtask;
}

export async function deleteSubtask(id: string): Promise<void> {
  const { data, error } = await supabase.from('subtasks').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Alt görev bulunamadı.');
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string | null;
  priority: number;
  tags: string[];
  start_date: string | null;
  due_date: string | null;
  recurrence_rule: string | null;
  goal_id: string | null;
  project_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  user_id: string;
  title: string;
  completed_at: string | null;
  position: number;
}

export interface TaskInput {
  title: string;
  description: string | null;
  category: string | null;
  priority: number;
  tags: string[];
  start_date: string | null;
  due_date: string | null;
  recurrence_rule: string | null;
  goal_id: string | null;
  project_id: string | null;
}

export const PRIORITY_LABELS: Record<number, string> = { 1: 'Düşük', 2: 'Normal', 3: 'Yüksek', 4: 'Acil' };

export function taskToInput(t: Task): TaskInput {
  return {
    title: t.title,
    description: t.description,
    category: t.category,
    priority: t.priority,
    tags: t.tags,
    start_date: t.start_date,
    due_date: t.due_date,
    recurrence_rule: t.recurrence_rule,
    goal_id: t.goal_id,
    project_id: t.project_id,
  };
}

import type { Task } from '../tasks/types';
import type { Goal, Project } from './types';

type TaskLink = Pick<Task, 'goal_id' | 'project_id' | 'completed_at'>;

export interface GoalProgress {
  percent: number;
  mode: 'completed' | 'auto' | 'manual';
  done: number;
  total: number;
}

/**
 * Hedef ilerlemesi: tamamlanmışsa %100; bağlı görev veya alt hedef varsa bunların tamamlanma oranı (otomatik);
 * hiçbiri yoksa kullanıcının elle girdiği yüzde.
 */
export function goalProgress(goal: Goal, goals: Goal[], tasks: TaskLink[]): GoalProgress {
  if (goal.completed_at !== null) return { percent: 100, mode: 'completed', done: 0, total: 0 };
  const linkedTasks = tasks.filter((t) => t.goal_id === goal.id);
  const children = goals.filter((g) => g.parent_goal_id === goal.id);
  const total = linkedTasks.length + children.length;
  if (total === 0) return { percent: goal.progress_percent, mode: 'manual', done: 0, total: 0 };
  const done = linkedTasks.filter((t) => t.completed_at !== null).length + children.filter((g) => g.completed_at !== null).length;
  return { percent: Math.round((done / total) * 100), mode: 'auto', done, total };
}

export interface ProjectProgress { total: number; done: number; percent: number | null }

export function projectProgress(project: Project, tasks: TaskLink[]): ProjectProgress {
  const linked = tasks.filter((t) => t.project_id === project.id);
  const done = linked.filter((t) => t.completed_at !== null).length;
  return { total: linked.length, done, percent: linked.length > 0 ? Math.round((done / linked.length) * 100) : null };
}

/** `goalId` hedefinin altındaki tüm hedefler (çocuk, torun...). */
export function descendantIds(goals: Goal[], goalId: string): Set<string> {
  const out = new Set<string>();
  const stack = [goalId];
  while (stack.length > 0) {
    const cur = stack.pop() as string;
    for (const g of goals) {
      if (g.parent_goal_id === cur && !out.has(g.id)) {
        out.add(g.id);
        stack.push(g.id);
      }
    }
  }
  return out;
}

/** `goalId` hedefine üst hedef olarak `parentId` atanırsa döngü oluşur mu? */
export function wouldCycle(goals: Goal[], goalId: string, parentId: string | null): boolean {
  if (parentId === null) return false;
  return parentId === goalId || descendantIds(goals, goalId).has(parentId);
}

export type GoalState = 'completed' | 'overdue' | 'open';

export function goalState(goal: Goal, today: string): GoalState {
  if (goal.completed_at !== null) return 'completed';
  if (goal.end_date !== null && goal.end_date < today) return 'overdue';
  return 'open';
}

export interface GoalNode { goal: Goal; depth: number }

/** Hedefleri üst-alt sırasıyla düzleştirir. Üst hedefi listede olmayanlar kök sayılır. */
export function flattenGoals(goals: Goal[]): GoalNode[] {
  const ids = new Set(goals.map((g) => g.id));
  const byParent = new Map<string | null, Goal[]>();
  for (const g of goals) {
    const key = g.parent_goal_id !== null && ids.has(g.parent_goal_id) ? g.parent_goal_id : null;
    const list = byParent.get(key);
    if (list) list.push(g);
    else byParent.set(key, [g]);
  }
  const sortFn = (a: Goal, b: Goal) => (a.end_date ?? '9999').localeCompare(b.end_date ?? '9999') || a.title.localeCompare(b.title, 'tr');
  const out: GoalNode[] = [];
  const seen = new Set<string>();
  const visit = (parent: string | null, depth: number) => {
    for (const g of [...(byParent.get(parent) ?? [])].sort(sortFn)) {
      if (seen.has(g.id)) continue;
      seen.add(g.id);
      out.push({ goal: g, depth });
      visit(g.id, depth + 1);
    }
  };
  visit(null, 0);
  // Döngülü (bozuk) kayıtlar olsa bile hiçbir hedef listeden kaybolmaz.
  for (const g of [...goals].sort(sortFn)) {
    if (seen.has(g.id)) continue;
    seen.add(g.id);
    out.push({ goal: g, depth: 0 });
    visit(g.id, 1);
  }
  return out;
}

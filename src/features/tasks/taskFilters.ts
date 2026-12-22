import { addDays, daysBetween, isRecurrence, nextOccurrence } from '../../lib/dates';
import type { Task } from './types';

export type TaskView = 'open' | 'today' | 'overdue' | 'upcoming' | 'completed' | 'all';
export type TaskSort = 'due' | 'priority' | 'created' | 'title';

export const VIEW_LABELS: Record<TaskView, string> = {
  open: 'Açık',
  today: 'Bugün',
  overdue: 'Geciken',
  upcoming: 'Yaklaşan',
  completed: 'Tamamlanan',
  all: 'Tümü',
};

export function matchesView(task: Task, view: TaskView, today: string): boolean {
  const done = task.completed_at !== null;
  switch (view) {
    case 'all':
      return true;
    case 'completed':
      return done;
    case 'open':
      return !done;
    case 'today':
      return !done && task.due_date === today;
    case 'overdue':
      return !done && task.due_date !== null && task.due_date < today;
    case 'upcoming':
      return !done && task.due_date !== null && task.due_date > today;
  }
}

export function matchesQuery(task: Task, query: string): boolean {
  const q = query.trim().toLocaleLowerCase('tr');
  if (!q) return true;
  const haystack = [task.title, task.description ?? '', task.category ?? '', ...task.tags].join(' ').toLocaleLowerCase('tr');
  return haystack.includes(q);
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const copy = [...tasks];
  copy.sort((a, b) => {
    switch (sort) {
      case 'due': {
        if (a.due_date === b.due_date) return b.priority - a.priority;
        if (a.due_date === null) return 1;
        if (b.due_date === null) return -1;
        return a.due_date < b.due_date ? -1 : 1;
      }
      case 'priority':
        return b.priority - a.priority || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999');
      case 'created':
        return b.created_at.localeCompare(a.created_at);
      case 'title':
        return a.title.localeCompare(b.title, 'tr');
    }
  });
  return copy;
}

/**
 * Tamamlanan tekrarlayan görevin bir sonraki tarihlerini hesaplar.
 * Son tarih, bugüne ya da sonrasına gelene kadar kuralla ilerletilir. Başlangıç tarihi aynı farkla kaydırılır.
 */
export function nextRecurringDates(task: Task, today: string): { start: string | null; due: string } | null {
  if (!task.due_date || !isRecurrence(task.recurrence_rule)) return null;
  let due = nextOccurrence(task.due_date, task.recurrence_rule);
  for (let i = 0; i < 1000 && due < today; i++) due = nextOccurrence(due, task.recurrence_rule);
  const start = task.start_date ? addDays(due, -daysBetween(task.start_date, task.due_date)) : null;
  return { start, due };
}

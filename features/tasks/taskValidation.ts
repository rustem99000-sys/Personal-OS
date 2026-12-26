import { isRecurrence } from '../../lib/dates';
import type { TaskInput } from './types';

export interface TaskFormValues {
  title: string;
  description: string;
  category: string;
  priority: string;
  startDate: string;
  dueDate: string;
  recurrence: string;
  tags: string;
  goalId: string;
  projectId: string;
}

export interface TaskFormErrors {
  title?: string;
  description?: string;
  category?: string;
  startDate?: string;
  dueDate?: string;
  recurrence?: string;
  tags?: string;
}

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const tag = part.trim();
    if (!tag) continue;
    const key = tag.toLocaleLowerCase('tr');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

export function validateTaskForm(v: TaskFormValues): { errors: TaskFormErrors; input: TaskInput | null } {
  const errors: TaskFormErrors = {};
  const title = v.title.trim();
  const description = v.description.trim();
  const category = v.category.trim();
  const tags = parseTags(v.tags);
  const priority = Number(v.priority);

  if (!title) errors.title = 'Başlık gerekli.';
  else if (title.length > 200) errors.title = 'Başlık en fazla 200 karakter olabilir.';
  if (description.length > 2000) errors.description = 'Açıklama en fazla 2000 karakter olabilir.';
  if (category.length > 50) errors.category = 'Kategori en fazla 50 karakter olabilir.';
  if (tags.length > 10) errors.tags = 'En fazla 10 etiket ekleyebilirsin.';
  else if (tags.some((t) => t.length > 30)) errors.tags = 'Her etiket en fazla 30 karakter olabilir.';
  if (v.startDate && v.dueDate && v.startDate > v.dueDate) errors.dueDate = 'Son tarih, başlangıç tarihinden önce olamaz.';
  if (v.recurrence && !isRecurrence(v.recurrence)) errors.recurrence = 'Geçersiz tekrar seçimi.';
  else if (v.recurrence && !v.dueDate) errors.recurrence = 'Tekrarlayan görev için son tarih gerekli.';

  if (Object.keys(errors).length > 0 || !Number.isInteger(priority) || priority < 1 || priority > 4) {
    return { errors, input: null };
  }

  return {
    errors,
    input: {
      title,
      description: description || null,
      category: category || null,
      priority,
      tags,
      start_date: v.startDate || null,
      due_date: v.dueDate || null,
      recurrence_rule: v.recurrence || null,
      goal_id: v.goalId || null,
      project_id: v.projectId || null,
    },
  };
}

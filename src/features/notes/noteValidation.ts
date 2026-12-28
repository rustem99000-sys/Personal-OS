import { parseTags } from '../tasks/taskValidation';
import { MAX_CONTENT } from './types';
import type { JournalInput, NoteInput } from './types';

export interface NoteFormValues { title: string; content: string; category: string; tags: string; pinned: boolean; taskId: string; projectId: string }
export interface NoteFormErrors { title?: string; content?: string; category?: string; tags?: string }

export function validateNoteForm(v: NoteFormValues): { errors: NoteFormErrors; input: NoteInput | null } {
  const errors: NoteFormErrors = {};
  const title = v.title.trim();
  const category = v.category.trim();
  const tags = parseTags(v.tags);
  if (title.length > 200) errors.title = 'Başlık en fazla 200 karakter olabilir.';
  if (v.content.length > MAX_CONTENT) errors.content = `Not en fazla ${MAX_CONTENT} karakter olabilir.`;
  if (!title && v.content.trim() === '') errors.content = 'Başlık veya içerik girmelisin.';
  if (category.length > 50) errors.category = 'Kategori en fazla 50 karakter olabilir.';
  if (tags.length > 10) errors.tags = 'En fazla 10 etiket ekleyebilirsin.';
  else if (tags.some((t) => t.length > 30)) errors.tags = 'Her etiket en fazla 30 karakter olabilir.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return {
    errors,
    input: { title, content: v.content, category: category || null, tags, pinned: v.pinned, task_id: v.taskId || null, project_id: v.projectId || null },
  };
}

export interface JournalFormValues { date: string; title: string; content: string; tags: string }
export interface JournalFormErrors { date?: string; title?: string; content?: string; tags?: string }

export function validateJournalForm(v: JournalFormValues): { errors: JournalFormErrors; input: JournalInput | null } {
  const errors: JournalFormErrors = {};
  const title = v.title.trim();
  const tags = parseTags(v.tags);
  if (!v.date) errors.date = 'Tarih gerekli.';
  if (title.length > 200) errors.title = 'Başlık en fazla 200 karakter olabilir.';
  if (v.content.trim() === '') errors.content = 'Günlük yazısı boş olamaz.';
  else if (v.content.length > MAX_CONTENT) errors.content = `Yazı en fazla ${MAX_CONTENT} karakter olabilir.`;
  if (tags.length > 10) errors.tags = 'En fazla 10 etiket ekleyebilirsin.';
  else if (tags.some((t) => t.length > 30)) errors.tags = 'Her etiket en fazla 30 karakter olabilir.';
  if (Object.keys(errors).length > 0) return { errors, input: null };
  return { errors, input: { entry_date: v.date, title: title || null, content: v.content, tags } };
}

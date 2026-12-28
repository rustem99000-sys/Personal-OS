import { wouldCycle } from './goalLogic';
import type { Goal, GoalHorizon, GoalInput, ProjectInput, ProjectStatus } from './types';

const HORIZONS: GoalHorizon[] = ['short', 'long'];
const STATUSES: ProjectStatus[] = ['planned', 'active', 'paused', 'completed', 'cancelled'];

export interface GoalFormValues {
  title: string; category: string; horizon: string; startDate: string; endDate: string; progress: string;
  parentId: string; projectId: string; completed: boolean;
}
export interface GoalFormErrors { title?: string; category?: string; horizon?: string; endDate?: string; progress?: string; parentId?: string }

export function validateGoalForm(v: GoalFormValues, goalId: string | null, allGoals: Goal[]): { errors: GoalFormErrors; input: GoalInput | null } {
  const errors: GoalFormErrors = {};
  const title = v.title.trim();
  const category = v.category.trim();
  const horizon = HORIZONS.find((h) => h === v.horizon);
  const progress = v.progress.trim() === '' ? 0 : Number(v.progress);
  if (!title) errors.title = 'Hedef başlığı gerekli.';
  else if (title.length > 200) errors.title = 'Başlık en fazla 200 karakter olabilir.';
  if (category.length > 50) errors.category = 'Kategori en fazla 50 karakter olabilir.';
  if (!horizon) errors.horizon = 'Vade seç.';
  if (v.startDate && v.endDate && v.endDate < v.startDate) errors.endDate = 'Bitiş tarihi başlangıçtan önce olamaz.';
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) errors.progress = 'İlerleme 0 ile 100 arasında tam sayı olmalı.';
  if (v.parentId) {
    if (!allGoals.some((g) => g.id === v.parentId)) errors.parentId = 'Üst hedef bulunamadı.';
    else if (goalId && wouldCycle(allGoals, goalId, v.parentId)) errors.parentId = 'Bir hedef kendisinin veya alt hedeflerinin altına taşınamaz.';
  }
  if (Object.keys(errors).length > 0 || !horizon) return { errors, input: null };
  return {
    errors,
    input: {
      parent_goal_id: v.parentId || null, project_id: v.projectId || null, title, category: category || null, horizon,
      start_date: v.startDate || null, end_date: v.endDate || null, progress_percent: progress, completed: v.completed,
    },
  };
}

export interface ProjectFormValues {
  name: string; description: string; status: string; priority: string; startDate: string; endDate: string; notes: string;
}
export interface ProjectFormErrors { name?: string; description?: string; status?: string; priority?: string; endDate?: string; notes?: string }

export function validateProjectForm(v: ProjectFormValues): { errors: ProjectFormErrors; input: ProjectInput | null } {
  const errors: ProjectFormErrors = {};
  const name = v.name.trim();
  const description = v.description.trim();
  const notes = v.notes.trim();
  const status = STATUSES.find((s) => s === v.status);
  const priority = Number(v.priority);
  if (!name) errors.name = 'Proje adı gerekli.';
  else if (name.length > 150) errors.name = 'Ad en fazla 150 karakter olabilir.';
  if (description.length > 2000) errors.description = 'Açıklama en fazla 2000 karakter olabilir.';
  if (!status) errors.status = 'Durum seç.';
  if (!Number.isInteger(priority) || priority < 1 || priority > 4) errors.priority = 'Öncelik seç.';
  if (v.startDate && v.endDate && v.endDate < v.startDate) errors.endDate = 'Bitiş tarihi başlangıçtan önce olamaz.';
  if (notes.length > 5000) errors.notes = 'Notlar en fazla 5000 karakter olabilir.';
  if (Object.keys(errors).length > 0 || !status) return { errors, input: null };
  return {
    errors,
    input: { name, description: description || null, status, priority, start_date: v.startDate || null, end_date: v.endDate || null, notes: notes || null },
  };
}

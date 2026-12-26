export type GoalHorizon = 'short' | 'long';
export type ProjectStatus = 'planned' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface Goal {
  id: string;
  user_id: string;
  parent_goal_id: string | null;
  project_id: string | null;
  title: string;
  category: string | null;
  horizon: GoalHorizon;
  start_date: string | null;
  end_date: string | null;
  progress_percent: number;
  completed_at: string | null;
  created_at: string;
}

export interface GoalInput {
  parent_goal_id: string | null;
  project_id: string | null;
  title: string;
  category: string | null;
  horizon: GoalHorizon;
  start_date: string | null;
  end_date: string | null;
  progress_percent: number;
  completed: boolean;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority: number;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ProjectInput {
  name: string;
  description: string | null;
  status: ProjectStatus;
  priority: number;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
}

export const HORIZON_LABELS: Record<GoalHorizon, string> = { short: 'Kısa vadeli', long: 'Uzun vadeli' };
export const STATUS_LABELS: Record<ProjectStatus, string> = {
  planned: 'Planlandı', active: 'Aktif', paused: 'Beklemede', completed: 'Tamamlandı', cancelled: 'İptal edildi',
};
export const PROJECT_PRIORITY_LABELS: Record<number, string> = { 1: 'Düşük', 2: 'Normal', 3: 'Yüksek', 4: 'Acil' };

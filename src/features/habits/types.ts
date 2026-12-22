export type Frequency = 'daily' | 'weekly' | 'custom';

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  frequency: Frequency;
  /** 1 = Pazartesi ... 7 = Pazar (yalnızca "custom" için). */
  weekdays: number[];
  /** Haftada kaç kez (yalnızca "weekly" için). */
  weekly_target: number | null;
  reminder_time: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  habit_id: string;
  log_date: string;
}

export interface HabitInput {
  name: string;
  category: string | null;
  frequency: Frequency;
  weekdays: number[];
  weekly_target: number | null;
}

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: 'Her gün',
  weekly: 'Haftada belirli sayıda',
  custom: 'Belirli günlerde',
};

export const WEEKDAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

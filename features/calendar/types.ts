export interface CalendarEvent {
  id: string;
  user_id: string;
  task_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  recurrence_rule: string | null;
  reminder_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface EventInput {
  title: string;
  description: string | null;
  category: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  recurrence_rule: string | null;
}

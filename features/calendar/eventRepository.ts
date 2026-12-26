import { supabase } from '../../lib/supabase';
import type { CalendarEvent, EventInput } from './types';

const COLUMNS =
  'id, user_id, task_id, title, description, category, starts_at, ends_at, all_day, recurrence_rule, reminder_minutes, created_at, updated_at';

export async function listEvents(): Promise<CalendarEvent[]> {
  const { data, error } = await supabase.from('events').select(COLUMNS).order('starts_at', { ascending: true }).limit(2000);
  if (error) throw error;
  return (data ?? []) as CalendarEvent[];
}

export async function createEvent(userId: string, input: EventInput): Promise<CalendarEvent> {
  const { data, error } = await supabase.from('events').insert({ ...input, user_id: userId }).select(COLUMNS).single();
  if (error) throw error;
  return data as CalendarEvent;
}

export async function updateEvent(id: string, input: EventInput): Promise<CalendarEvent> {
  const { data, error } = await supabase.from('events').update(input).eq('id', id).select(COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Etkinlik bulunamadı.');
  return data as CalendarEvent;
}

export async function deleteEvent(id: string): Promise<void> {
  const { data, error } = await supabase.from('events').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Etkinlik bulunamadı.');
}

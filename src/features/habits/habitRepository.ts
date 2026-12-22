import { supabase } from '../../lib/supabase';
import type { Habit, HabitInput, HabitLog } from './types';

const COLUMNS = 'id, user_id, name, category, frequency, weekdays, weekly_target, reminder_time, archived_at, created_at, updated_at';
const PAGE = 1000; // Supabase tek istekte en fazla 1000 satır döndürür; bu yüzden sayfalama yapılır.

export async function listHabits(): Promise<Habit[]> {
  const { data, error } = await supabase.from('habits').select(COLUMNS).order('created_at', { ascending: true }).limit(500);
  if (error) throw error;
  return (data ?? []) as Habit[];
}

export async function listLogs(): Promise<HabitLog[]> {
  const out: HabitLog[] = [];
  for (let page = 0; page < 200; page++) {
    const from = page * PAGE;
    const { data, error } = await supabase
      .from('habit_logs')
      .select('habit_id, log_date')
      .order('log_date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as HabitLog[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

export async function createHabit(userId: string, input: HabitInput): Promise<Habit> {
  const { data, error } = await supabase.from('habits').insert({ ...input, user_id: userId }).select(COLUMNS).single();
  if (error) throw error;
  return data as Habit;
}

export async function updateHabit(id: string, input: HabitInput): Promise<Habit> {
  const { data, error } = await supabase.from('habits').update(input).eq('id', id).select(COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Alışkanlık bulunamadı.');
  return data as Habit;
}

export async function setHabitArchived(id: string, archived: boolean): Promise<Habit> {
  const { data, error } = await supabase
    .from('habits')
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Alışkanlık bulunamadı.');
  return data as Habit;
}

export async function deleteHabit(id: string): Promise<void> {
  const { data, error } = await supabase.from('habits').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Alışkanlık bulunamadı.');
}

export async function addLog(userId: string, habitId: string, date: string): Promise<void> {
  const { error } = await supabase
    .from('habit_logs')
    .upsert({ habit_id: habitId, user_id: userId, log_date: date }, { onConflict: 'habit_id,log_date', ignoreDuplicates: true });
  if (error) throw error;
}

export async function removeLog(habitId: string, date: string): Promise<void> {
  const { error } = await supabase.from('habit_logs').delete().eq('habit_id', habitId).eq('log_date', date);
  if (error) throw error;
}

import { supabase } from '../../lib/supabase';

export type Theme = 'light' | 'dark' | 'system';

export async function fetchTheme(userId: string): Promise<Theme | null> {
  const { data, error } = await supabase.from('user_settings').select('theme').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  const t = data?.theme;
  return t === 'light' || t === 'dark' || t === 'system' ? t : null;
}

export async function saveTheme(userId: string, theme: Theme): Promise<void> {
  const { data, error } = await supabase.from('user_settings').update({ theme }).eq('user_id', userId).select('user_id');
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Ayar kaydı bulunamadı.');
}

import { supabase } from '../../lib/supabase';

export interface Profile {
  id: string;
  display_name: string | null;
  timezone: string;
  currency: string;
}

const COLUMNS = 'id, display_name, timezone, currency';

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(COLUMNS).eq('id', userId).maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? null;
}

export async function updateProfile(
  userId: string,
  patch: Partial<Pick<Profile, 'display_name' | 'timezone' | 'currency'>>,
): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select(COLUMNS).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Profil kaydı bulunamadı.');
  return data as Profile;
}

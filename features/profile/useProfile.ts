import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { dataErrorMessage } from '../../lib/errors';
import { getProfile, updateProfile } from './profileRepository';
import type { Profile } from './profileRepository';

export function useProfile() {
  const { user } = useAuth();
  const userId = user?.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const p = await getProfile(userId);
      setProfile(p);
      if (!p) setError('Profil kaydı bulunamadı.');
    } catch (e) {
      setError(dataErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    async (patch: Partial<Pick<Profile, 'display_name' | 'timezone' | 'currency'>>) => {
      if (!userId) throw new Error('Oturum yok.');
      const next = await updateProfile(userId, patch);
      setProfile(next);
    },
    [userId],
  );

  return { profile, loading, error, reload: load, save };
}

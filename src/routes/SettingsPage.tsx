import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { useProfile } from '../features/profile/useProfile';
import { useTheme } from '../features/theme/ThemeContext';
import type { Theme } from '../features/theme/themeRepository';
import { dataErrorMessage } from '../lib/errors';
import { validateDisplayName } from '../lib/validators';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field, SelectField } from '../ui/Field';
import { Spinner } from '../ui/Spinner';
import { useToast } from '../ui/Toast';

const CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'];
const FALLBACK_ZONES = ['Europe/Istanbul', 'UTC', 'Europe/London', 'Europe/Berlin', 'America/New_York'];
const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

function listTimeZones(current?: string): string[] {
  let zones: string[] = [];
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
    zones = fn ? fn('timeZone') : [];
  } catch {
    zones = [];
  }
  if (zones.length === 0) zones = FALLBACK_ZONES;
  if (current && !zones.includes(current)) zones = [current, ...zones];
  return zones;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { profile, loading, error, reload, save } = useProfile();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [name, setName] = useState('');
  const [timezone, setTimezone] = useState('Europe/Istanbul');
  const [currency, setCurrency] = useState('TRY');
  const [nameError, setNameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.display_name ?? '');
    setTimezone(profile.timezone);
    setCurrency(profile.currency);
  }, [profile]);

  const zones = useMemo(() => listTimeZones(profile?.timezone), [profile?.timezone]);
  const currencies = useMemo(
    () => (profile && !CURRENCIES.includes(profile.currency) ? [profile.currency, ...CURRENCIES] : CURRENCIES),
    [profile],
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const v = validateDisplayName(name);
    setNameError(v);
    setFormError(undefined);
    if (v) return;
    setBusy(true);
    try {
      await save({ display_name: name.trim() || null, timezone, currency });
      toast.push('success', 'Profil kaydedildi.');
    } catch (err) {
      setFormError(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onTheme(next: Theme) {
    try {
      await setTheme(next);
    } catch {
      toast.push('error', 'Tema tercihi kaydedilemedi.');
    }
  }

  return (
    <>
      <h1>Ayarlar</h1>

      <Card title="Profil">
        {loading ? (
          <Spinner />
        ) : error || !profile ? (
          <div>
            <p className="form-error" role="alert">{error ?? 'Profil yüklenemedi.'}</p>
            <Button variant="secondary" onClick={() => void reload()}>Tekrar dene</Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <Field label="E-posta" value={user?.email ?? ''} readOnly disabled />
            <Field label="Görünen ad" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} error={nameError} />
            <SelectField label="Saat dilimi" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {zones.map((z) => <option key={z} value={z}>{z}</option>)}
            </SelectField>
            <SelectField label="Para birimi" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </SelectField>
            <Button type="submit" loading={busy}>Kaydet</Button>
          </form>
        )}
      </Card>

      <Card title="Görünüm">
        <fieldset className="radio-group">
          <legend>Tema</legend>
          {THEMES.map((t) => (
            <label key={t.value} className="radio">
              <input type="radio" name="theme" value={t.value} checked={theme === t.value} onChange={() => void onTheme(t.value)} />
              {t.label}
            </label>
          ))}
        </fieldset>
      </Card>

      <Card title="Veri ve hesap">
        <p className="muted">
          Verilerini dışa aktarma ve hesabı silme özellikleri henüz geliştirilmedi (Aşama 5). Bildirim ve AI izinleri de ilgili
          aşamalarda buraya eklenecek.
        </p>
      </Card>
    </>
  );
}

import { useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Field, SelectField } from '../../ui/Field';
import { validateHabitForm } from './habitValidation';
import type { HabitFormErrors, HabitFormValues } from './habitValidation';
import { FREQUENCY_LABELS, WEEKDAY_SHORT } from './types';
import type { Habit, HabitInput } from './types';

interface Props {
  initial?: Habit;
  onSubmit: (input: HabitInput) => Promise<void>;
  onCancel: () => void;
}

export function HabitForm({ initial, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<HabitFormValues>(() => ({
    name: initial?.name ?? '',
    category: initial?.category ?? '',
    frequency: initial?.frequency ?? 'daily',
    weekdays: initial?.weekdays ?? [],
    weeklyTarget: String(initial?.weekly_target ?? 3),
  }));
  const [errors, setErrors] = useState<HabitFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  function set<K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function toggleDay(day: number) {
    setValues((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(day) ? prev.weekdays.filter((d) => d !== day) : [...prev.weekdays, day],
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateHabitForm(values);
    setErrors(found);
    setFormError(undefined);
    if (!input) return;
    setBusy(true);
    try {
      await onSubmit(input);
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Alışkanlığı düzenle' : 'Yeni alışkanlık'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Ad" value={values.name} maxLength={100} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
      <div className="form-row">
        <Field label="Kategori" value={values.category} maxLength={50} onChange={(e) => set('category', e.target.value)} error={errors.category} />
        <SelectField label="Ne sıklıkla?" value={values.frequency} onChange={(e) => set('frequency', e.target.value)} error={errors.frequency}>
          {Object.entries(FREQUENCY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </SelectField>
      </div>
      {values.frequency === 'custom' && (
        <fieldset className="radio-group">
          <legend>Hangi günler?</legend>
          <div className="weekday-picks">
            {WEEKDAY_SHORT.map((label, i) => (
              <label key={label} className="weekday-pick">
                <input type="checkbox" checked={values.weekdays.includes(i + 1)} onChange={() => toggleDay(i + 1)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {errors.weekdays && <p className="error" role="alert">{errors.weekdays}</p>}
        </fieldset>
      )}
      {values.frequency === 'weekly' && (
        <SelectField label="Haftada kaç kez?" value={values.weeklyTarget} onChange={(e) => set('weeklyTarget', e.target.value)} error={errors.weeklyTarget}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
        </SelectField>
      )}
      {initial && <p className="hint">Sıklığı değiştirirsen seri ve yüzde hesapları geçmiş günler için de yeni sıklığa göre yeniden hesaplanır. Geçmiş kayıtlar silinmez.</p>}
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Alışkanlığı ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

import { useState } from 'react';
import type { FormEvent } from 'react';
import { RECURRENCE_LABELS, addDays } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { validateEventForm } from './eventValidation';
import type { EventFormErrors, EventFormValues } from './eventValidation';
import type { CalendarEvent, EventInput } from './types';

interface Props {
  tz: string;
  initial?: CalendarEvent;
  defaultDate: string;
  /** true: kaydedildi ve form kapanacak; false: kullanıcı vazgeçti, form açık kalır. */
  onSubmit: (input: EventInput) => Promise<boolean>;
  onCancel: () => void;
  onDelete?: () => void;
}

function toValues(tz: string, defaultDate: string, ev?: CalendarEvent): EventFormValues {
  if (!ev) {
    return {
      title: '', description: '', category: '', allDay: false,
      startDate: defaultDate, startTime: '09:00', endDate: defaultDate, endTime: '10:00', recurrence: '',
    };
  }
  const s = utcToZoned(Date.parse(ev.starts_at), tz);
  const e = utcToZoned(Date.parse(ev.ends_at), tz);
  return {
    title: ev.title,
    description: ev.description ?? '',
    category: ev.category ?? '',
    allDay: ev.all_day,
    startDate: s.date,
    startTime: ev.all_day ? '09:00' : s.time,
    endDate: ev.all_day ? addDays(e.date, -1) : e.date,
    endTime: ev.all_day ? '10:00' : e.time,
    recurrence: ev.recurrence_rule ?? '',
  };
}

export function EventForm({ tz, initial, defaultDate, onSubmit, onCancel, onDelete }: Props) {
  const [values, setValues] = useState<EventFormValues>(() => toValues(tz, defaultDate, initial));
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function setStartDate(value: string) {
    setValues((prev) => ({ ...prev, startDate: value, endDate: prev.endDate < value ? value : prev.endDate }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateEventForm(values, tz);
    setErrors(found);
    setFormError(undefined);
    if (!input) return;
    setBusy(true);
    try {
      const closed = await onSubmit(input);
      if (!closed) setBusy(false);
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Etkinliği düzenle' : 'Yeni etkinlik'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Başlık" value={values.title} maxLength={200} onChange={(e) => set('title', e.target.value)} error={errors.title} autoFocus />
      <TextAreaField label="Açıklama" value={values.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      <label className="radio">
        <input type="checkbox" checked={values.allDay} onChange={(e) => set('allDay', e.target.checked)} /> Tüm gün
      </label>
      <div className="form-row">
        <Field label="Başlangıç tarihi" type="date" value={values.startDate} onChange={(e) => setStartDate(e.target.value)} error={errors.startDate} />
        {!values.allDay && <Field label="Başlangıç saati" type="time" value={values.startTime} onChange={(e) => set('startTime', e.target.value)} error={errors.startTime} />}
      </div>
      <div className="form-row">
        <Field label="Bitiş tarihi" type="date" value={values.endDate} onChange={(e) => set('endDate', e.target.value)} error={errors.endDate} />
        {!values.allDay && <Field label="Bitiş saati" type="time" value={values.endTime} onChange={(e) => set('endTime', e.target.value)} error={errors.endTime} />}
      </div>
      <div className="form-row">
        <SelectField label="Tekrar" value={values.recurrence} onChange={(e) => set('recurrence', e.target.value)} error={errors.recurrence}>
          <option value="">Tekrarlama</option>
          {Object.entries(RECURRENCE_LABELS).map(([rule, label]) => <option key={rule} value={rule}>{label}</option>)}
        </SelectField>
        <Field label="Kategori" value={values.category} maxLength={50} onChange={(e) => set('category', e.target.value)} error={errors.category} />
      </div>
      {initial?.recurrence_rule && <p className="hint">Tekrarlayan etkinlikte yapılan değişiklik ve silme tüm tekrarlara uygulanır.</p>}
      <p className="hint">Saatler profilindeki saat dilimine ({tz}) göre kaydedilir.</p>
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Etkinliği ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
        {onDelete && <Button variant="danger" onClick={onDelete} disabled={busy}>Sil</Button>}
      </div>
    </form>
  );
}

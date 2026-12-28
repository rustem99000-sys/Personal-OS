import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { validateSessionForm } from './educationValidation';
import type { SessionFormErrors, SessionFormValues } from './educationValidation';
import type { SessionInput, StudySession, Subject, Topic } from './types';

interface Props {
  tz: string;
  subjects: Subject[];
  topics: Topic[];
  initial?: StudySession;
  prefill?: Partial<SessionFormValues>;
  onSubmit: (input: SessionInput) => Promise<void>;
  onCancel: () => void;
}

function initialValues(tz: string, initial?: StudySession, prefill?: Partial<SessionFormValues>): SessionFormValues {
  if (initial) {
    const z = utcToZoned(Date.parse(initial.started_at), tz);
    return {
      subjectId: initial.subject_id,
      topicId: initial.topic_id ?? '',
      date: z.date,
      time: z.time,
      minutes: String(Math.max(1, Math.round(initial.duration_seconds / 60))),
      questions: String(initial.question_count),
      correct: String(initial.correct_count),
      wrong: String(initial.wrong_count),
      notes: initial.notes ?? '',
    };
  }
  const now = utcToZoned(Date.now(), tz);
  return {
    subjectId: '', topicId: '', date: now.date, time: now.time, minutes: '30', questions: '', correct: '', wrong: '', notes: '',
    ...prefill,
  };
}

export function SessionForm({ tz, subjects, topics, initial, prefill, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<SessionFormValues>(() => initialValues(tz, initial, prefill));
  const [errors, setErrors] = useState<SessionFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const subjectTopics = useMemo(() => topics.filter((t) => t.subject_id === values.subjectId), [topics, values.subjectId]);

  function set<K extends keyof SessionFormValues>(key: K, value: SessionFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateSessionForm(values, tz);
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
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Çalışma kaydını düzenle' : 'Çalışma kaydı'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <SelectField label="Ders" value={values.subjectId} onChange={(e) => setValues((p) => ({ ...p, subjectId: e.target.value, topicId: '' }))} error={errors.subjectId}>
          <option value="">Ders seç</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </SelectField>
        <SelectField label="Konu (isteğe bağlı)" value={values.topicId} onChange={(e) => set('topicId', e.target.value)} disabled={!values.subjectId}>
          <option value="">Konu seçilmedi</option>
          {subjectTopics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </SelectField>
      </div>
      <div className="form-row">
        <Field label="Tarih" type="date" value={values.date} onChange={(e) => set('date', e.target.value)} error={errors.date} />
        <Field label="Başlangıç saati" type="time" value={values.time} onChange={(e) => set('time', e.target.value)} error={errors.time} />
        <Field label="Süre (dakika)" type="number" inputMode="numeric" min={1} max={1440} value={values.minutes} onChange={(e) => set('minutes', e.target.value)} error={errors.minutes} />
      </div>
      <div className="form-row">
        <Field label="Soru sayısı" type="number" inputMode="numeric" min={0} value={values.questions} onChange={(e) => set('questions', e.target.value)} error={errors.questions} />
        <Field label="Doğru" type="number" inputMode="numeric" min={0} value={values.correct} onChange={(e) => set('correct', e.target.value)} error={errors.correct} />
        <Field label="Yanlış" type="number" inputMode="numeric" min={0} value={values.wrong} onChange={(e) => set('wrong', e.target.value)} error={errors.wrong} />
      </div>
      <TextAreaField label="Not" value={values.notes} onChange={(e) => set('notes', e.target.value)} error={errors.notes} />
      <p className="hint">Saat dilimi: {tz}. Soru çözmediysen soru alanlarını boş bırakabilirsin.</p>
      <div className="form-actions">
        <Button type="submit" loading={busy}>Kaydet</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, TextAreaField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { validateExerciseForm } from './sportValidation';
import type { ExerciseFormErrors } from './sportValidation';
import type { Exercise, ExerciseInput } from './types';
import type { SportApi } from './useSport';

function ExerciseForm({ initial, onSubmit, onCancel }: { initial?: Exercise; onSubmit: (i: ExerciseInput) => Promise<void>; onCancel: () => void }) {
  const [values, setValues] = useState({ name: initial?.name ?? '', muscle: initial?.muscle_group ?? '', notes: initial?.notes ?? '' });
  const [errors, setErrors] = useState<ExerciseFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateExerciseForm(values);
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
    <form onSubmit={submit} noValidate aria-label={initial ? 'Egzersizi düzenle' : 'Yeni egzersiz'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Egzersiz adı" value={values.name} maxLength={100} onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))} error={errors.name} autoFocus />
        <Field label="Kas grubu (isteğe bağlı)" value={values.muscle} maxLength={50} onChange={(e) => setValues((p) => ({ ...p, muscle: e.target.value }))} error={errors.muscle} />
      </div>
      <TextAreaField label="Not" value={values.notes} onChange={(e) => setValues((p) => ({ ...p, notes: e.target.value }))} error={errors.notes} />
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Egzersizi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function ExercisesTab({ sport }: { sport: SportApi }) {
  const toast = useToast();
  const { exercises, items, sets } = sport;
  const [form, setForm] = useState<Exercise | 'new' | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return q ? exercises.filter((e) => `${e.name} ${e.muscle_group ?? ''}`.toLocaleLowerCase('tr').includes(q)) : exercises;
  }, [exercises, query]);

  async function save(input: ExerciseInput) {
    if (form === 'new') {
      await sport.addExercise(input);
      toast.push('success', 'Egzersiz eklendi.');
    } else if (form) {
      await sport.editExercise(form.id, input);
      toast.push('success', 'Egzersiz güncellendi.');
    }
    setForm(null);
  }

  async function remove(e: Exercise) {
    const setCount = sets.filter((s) => s.exercise_id === e.id).length;
    const itemCount = items.filter((i) => i.exercise_id === e.id).length;
    if (!window.confirm(`"${e.name}" egzersizi silinecek. ${setCount} set kaydı ve ${itemCount} program öğesi de silinecek. Devam edilsin mi?`)) return;
    setBusyId(e.id);
    try {
      await sport.removeExercise(e.id);
      toast.push('success', 'Egzersiz silindi.');
    } catch (err) {
      toast.push('error', `Egzersiz silinemedi. ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <h2>Egzersizler</h2>
        <Button onClick={() => setForm('new')}>Yeni egzersiz</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni egzersiz' : 'Egzersizi düzenle'}>
          <ExerciseForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {exercises.length === 0 ? (
        <Card><EmptyState title="Henüz egzersiz yok" description="Antrenmanlarında kullanacağın egzersizleri ekle." action={<Button onClick={() => setForm('new')}>Yeni egzersiz</Button>} /></Card>
      ) : (
        <>
          <div className="field">
            <label htmlFor="ex-search">Ara</label>
            <input id="ex-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ad veya kas grubu" />
          </div>
          {shown.length === 0 ? (
            <p className="muted">Eşleşen egzersiz yok.</p>
          ) : (
            <ul className="topic-list">
              {shown.map((e) => (
                <li key={e.id} className="topic">
                  <div className="topic-main">
                    <strong>{e.name}</strong>
                    <div className="task-meta">{e.muscle_group && <span className="badge">{e.muscle_group}</span>}</div>
                    {e.notes && <p className="task-desc muted">{e.notes}</p>}
                  </div>
                  <div className="task-actions">
                    <Button variant="secondary" onClick={() => setForm(e)} disabled={busyId === e.id}>Düzenle</Button>
                    <Button variant="secondary" onClick={() => void remove(e)} disabled={busyId === e.id}>Sil</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { centsToInput } from '../../lib/money';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import type { WorkoutRow } from './sportLogic';
import { validateWorkoutForm } from './sportValidation';
import type { SetRowValues, WorkoutFormErrors } from './sportValidation';
import type { Exercise, Program, ProgramItem, WorkoutInput } from './types';

interface Block { key: number; exerciseId: string; sets: SetRowValues[] }

interface Props {
  exercises: Exercise[];
  programs: Program[];
  initial?: WorkoutRow;
  prefill?: { programId: string; items: ProgramItem[] };
  defaultDate: string;
  onSubmit: (input: WorkoutInput) => Promise<void>;
  onCancel: () => void;
}

const emptySet = (): SetRowValues => ({ reps: '', weight: '' });

export function WorkoutForm({ exercises, programs, initial, prefill, defaultDate, onSubmit, onCancel }: Props) {
  const keyRef = useRef(1);
  const newKey = () => keyRef.current++;

  const [date, setDate] = useState(initial?.workout.performed_on ?? defaultDate);
  const [name, setName] = useState(initial?.workout.name ?? '');
  const [programId, setProgramId] = useState(initial?.workout.program_id ?? prefill?.programId ?? '');
  const [duration, setDuration] = useState(initial?.workout.duration_minutes ? String(initial.workout.duration_minutes) : '');
  const [completed, setCompleted] = useState(initial ? initial.completed : true);
  const [notes, setNotes] = useState(initial?.workout.notes ?? '');
  const [blocks, setBlocks] = useState<Block[]>(() => {
    if (initial) {
      return initial.exerciseIds.map((exId) => ({
        key: newKey(),
        exerciseId: exId,
        sets: initial.sets.filter((s) => s.exercise_id === exId).map((s) => ({ reps: s.reps === null ? '' : String(s.reps), weight: s.weightH === null ? '' : centsToInput(s.weightH) })),
      }));
    }
    if (prefill) {
      return prefill.items.map((it) => ({ key: newKey(), exerciseId: it.exercise_id, sets: Array.from({ length: it.target_sets ?? 3 }, emptySet) }));
    }
    return [];
  });
  const [errors, setErrors] = useState<WorkoutFormErrors>({ blocks: {} });
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const updateBlock = (key: number, fn: (b: Block) => Block) => setBlocks((prev) => prev.map((b) => (b.key === key ? fn(b) : b)));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateWorkoutForm({
      date, name, programId, duration, completed, notes,
      blocks: blocks.map((b) => ({ exerciseId: b.exerciseId, sets: b.sets })),
    });
    setErrors(found);
    setFormError(undefined);
    if (!input) return;
    setBusy(true);
    try {
      await onSubmit({ ...input, id: initial?.workout.id ?? null });
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }

  if (exercises.length === 0) {
    return <p className="form-error" role="alert">Antrenman kaydı için önce "Egzersizler" sekmesinden en az bir egzersiz ekle.</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Antrenmanı düzenle' : 'Yeni antrenman'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Tarih" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
        <Field label="Ad (isteğe bağlı)" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <Field label="Süre (dakika)" type="number" inputMode="numeric" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} error={errors.duration} />
      </div>
      <SelectField label="Program (isteğe bağlı)" value={programId} onChange={(e) => setProgramId(e.target.value)}>
        <option value="">Programsız</option>
        {programs.filter((p) => p.archived_at === null || p.id === programId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </SelectField>

      {blocks.map((b, bi) => (
        <fieldset key={b.key} className="workout-block">
          <legend>{exercises.find((x) => x.id === b.exerciseId)?.name ?? 'Egzersiz'}</legend>
          <SelectField label="Egzersiz" value={b.exerciseId} onChange={(e) => updateBlock(b.key, (x) => ({ ...x, exerciseId: e.target.value }))} error={errors.blocks[bi]}>
            <option value="">Egzersiz seç</option>
            {exercises.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </SelectField>
          <table className="data-table exam-table">
            <thead><tr><th scope="col">Set</th><th scope="col">Tekrar</th><th scope="col">Ağırlık (kg)</th><th scope="col"><span className="sr-only">Sil</span></th></tr></thead>
            <tbody>
              {b.sets.map((s, si) => (
                <tr key={si}>
                  <th scope="row">{si + 1}</th>
                  <td><input className="num-input" inputMode="numeric" aria-label={`${si + 1}. set tekrar`} value={s.reps} onChange={(e) => updateBlock(b.key, (x) => ({ ...x, sets: x.sets.map((r, i) => (i === si ? { ...r, reps: e.target.value } : r)) }))} /></td>
                  <td><input className="num-input" inputMode="decimal" aria-label={`${si + 1}. set ağırlık`} value={s.weight} onChange={(e) => updateBlock(b.key, (x) => ({ ...x, sets: x.sets.map((r, i) => (i === si ? { ...r, weight: e.target.value } : r)) }))} /></td>
                  <td><Button variant="ghost" aria-label={`${si + 1}. seti kaldır`} onClick={() => updateBlock(b.key, (x) => ({ ...x, sets: x.sets.filter((_, i) => i !== si) }))}>✕</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => updateBlock(b.key, (x) => ({ ...x, sets: [...x.sets, emptySet()] }))}>Set ekle</Button>
            <Button variant="ghost" onClick={() => setBlocks((prev) => prev.filter((x) => x.key !== b.key))}>Egzersizi kaldır</Button>
          </div>
        </fieldset>
      ))}
      <Button variant="secondary" onClick={() => setBlocks((prev) => [...prev, { key: newKey(), exerciseId: '', sets: [emptySet(), emptySet(), emptySet()] }])}>Egzersiz ekle</Button>
      {errors.sets && <p className="error" role="alert">{errors.sets}</p>}

      <label className="radio"><input type="checkbox" checked={completed} onChange={(e) => setCompleted(e.target.checked)} /> Tamamlandı</label>
      <TextAreaField label="Not" value={notes} onChange={(e) => setNotes(e.target.value)} error={errors.notes} />
      <p className="hint">Boş bıraktığın set satırları kaydedilmez. Ağırlık boşsa set vücut ağırlığıyla yapılmış sayılır ve hacme katkı yapmaz.</p>
      <div className="form-actions">
        <Button type="submit" loading={busy}>Kaydet</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

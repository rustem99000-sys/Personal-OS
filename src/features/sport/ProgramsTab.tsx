import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { validateItemForm, validateProgramForm } from './sportValidation';
import type { ItemFormErrors, ProgramFormErrors } from './sportValidation';
import { WEEKDAY_NAMES } from './types';
import type { Program, ProgramInput, ProgramItem } from './types';
import type { SportApi } from './useSport';

function ProgramForm({ initial, daysWithItems, onSubmit, onCancel }: {
  initial?: Program; daysWithItems: number[]; onSubmit: (i: ProgramInput) => Promise<void>; onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [restDays, setRestDays] = useState<number[]>(initial?.rest_days ?? []);
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<ProgramFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateProgramForm({ name, restDays, notes }, daysWithItems);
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
    <form onSubmit={submit} noValidate aria-label={initial ? 'Programı düzenle' : 'Yeni program'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Program adı" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} error={errors.name} autoFocus />
      <fieldset className="radio-group">
        <legend>Dinlenme günleri</legend>
        <div className="weekday-picks">
          {WEEKDAY_NAMES.map((label, i) => (
            <label key={label} className="weekday-pick">
              <input type="checkbox" checked={restDays.includes(i + 1)} onChange={() => setRestDays((prev) => (prev.includes(i + 1) ? prev.filter((d) => d !== i + 1) : [...prev, i + 1]))} />
              <span>{label.slice(0, 3)}</span>
            </label>
          ))}
        </div>
        {errors.restDays && <p className="error" role="alert">{errors.restDays}</p>}
      </fieldset>
      <TextAreaField label="Not" value={notes} onChange={(e) => setNotes(e.target.value)} error={errors.notes} />
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Programı ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

function ItemForm({ program, sport, onDone }: { program: Program; sport: SportApi; onDone: () => void }) {
  const toast = useToast();
  const [values, setValues] = useState({ exerciseId: '', weekday: '1', sets: '', reps: '' });
  const [errors, setErrors] = useState<ItemFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateItemForm(values, program.id, program.rest_days);
    setErrors(found);
    setFormError(undefined);
    if (!input) return;
    setBusy(true);
    try {
      await sport.addItem(input);
      toast.push('success', 'Egzersiz programa eklendi.');
      setValues((p) => ({ ...p, exerciseId: '', sets: '', reps: '' }));
    } catch (err) {
      setFormError(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Programa egzersiz ekle" className="topic-form">
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <SelectField label="Gün" value={values.weekday} onChange={(e) => setValues((p) => ({ ...p, weekday: e.target.value }))} error={errors.weekday}>
          {WEEKDAY_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}{program.rest_days.includes(i + 1) ? ' (dinlenme)' : ''}</option>)}
        </SelectField>
        <SelectField label="Egzersiz" value={values.exerciseId} onChange={(e) => setValues((p) => ({ ...p, exerciseId: e.target.value }))} error={errors.exerciseId}>
          <option value="">Egzersiz seç</option>
          {sport.exercises.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </SelectField>
      </div>
      <div className="form-row">
        <Field label="Hedef set (isteğe bağlı)" type="number" inputMode="numeric" min={1} value={values.sets} onChange={(e) => setValues((p) => ({ ...p, sets: e.target.value }))} error={errors.sets} />
        <Field label="Hedef tekrar (isteğe bağlı)" type="number" inputMode="numeric" min={1} value={values.reps} onChange={(e) => setValues((p) => ({ ...p, reps: e.target.value }))} error={errors.reps} />
      </div>
      <div className="form-actions">
        <Button type="submit" loading={busy}>Ekle</Button>
        <Button variant="secondary" onClick={onDone} disabled={busy}>Kapat</Button>
      </div>
    </form>
  );
}

export function ProgramsTab({ sport }: { sport: SportApi }) {
  const toast = useToast();
  const { exercises, programs, items } = sport;
  const [form, setForm] = useState<Program | 'new' | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Silinmiş egzersiz';
  const itemsByProgram = useMemo(() => {
    const map = new Map<string, ProgramItem[]>();
    for (const i of items) {
      const list = map.get(i.program_id);
      if (list) list.push(i);
      else map.set(i.program_id, [i]);
    }
    return map;
  }, [items]);
  const active = programs.filter((p) => p.archived_at === null);
  const archived = programs.filter((p) => p.archived_at !== null);

  async function guarded(id: string, action: () => Promise<void>, fail: string) {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      toast.push('error', `${fail} ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  async function save(input: ProgramInput) {
    if (form === 'new') {
      await sport.addProgram(input);
      toast.push('success', 'Program eklendi.');
    } else if (form) {
      await sport.editProgram(form.id, input);
      toast.push('success', 'Program güncellendi.');
    }
    setForm(null);
  }

  function removeProgram(p: Program) {
    const n = itemsByProgram.get(p.id)?.length ?? 0;
    if (!window.confirm(`"${p.name}" programı ve ${n} egzersiz öğesi silinecek. Bu programla kaydettiğin antrenmanlar silinmez, programsız kalır. Devam edilsin mi?`)) return;
    void guarded(p.id, async () => {
      await sport.removeProgram(p.id);
      toast.push('success', 'Program silindi.');
    }, 'Program silinemedi.');
  }

  function renderProgram(p: Program) {
    const list = itemsByProgram.get(p.id) ?? [];
    const open = expanded === p.id;
    return (
      <li key={p.id} className="subject">
        <div className="habit-head">
          <button type="button" className="task-title" aria-expanded={open} onClick={() => setExpanded(open ? null : p.id)}>{p.name}</button>
          <div className="task-meta">
            <span className="badge">{list.length} egzersiz</span>
            {p.rest_days.length > 0 && <span className="badge">Dinlenme: {p.rest_days.map((d) => WEEKDAY_NAMES[d - 1].slice(0, 3)).join(', ')}</span>}
            {p.archived_at && <span className="badge">Arşivde</span>}
          </div>
        </div>
        {p.notes && <p className="task-desc muted">{p.notes}</p>}
        <div className="task-actions">
          <Button variant="secondary" onClick={() => { setExpanded(p.id); setAddingFor(p.id); }} disabled={!!p.archived_at}>Egzersiz ekle</Button>
          <Button variant="secondary" onClick={() => setForm(p)} disabled={busyId === p.id}>Düzenle</Button>
          <Button variant="secondary" disabled={busyId === p.id} onClick={() => void guarded(p.id, () => sport.archiveProgram(p.id, p.archived_at === null), 'İşlem tamamlanamadı.')}>
            {p.archived_at ? 'Arşivden çıkar' : 'Arşivle'}
          </Button>
          <Button variant="secondary" onClick={() => removeProgram(p)} disabled={busyId === p.id}>Sil</Button>
        </div>
        {open && (
          <div className="habit-detail">
            {addingFor === p.id && <ItemForm program={p} sport={sport} onDone={() => setAddingFor(null)} />}
            {list.length === 0 ? (
              <p className="muted">Bu programa henüz egzersiz eklenmedi.</p>
            ) : (
              WEEKDAY_NAMES.map((dayName, di) => {
                const dayItems = list.filter((i) => i.weekday === di + 1).sort((a, b) => a.position - b.position);
                if (dayItems.length === 0) return null;
                return (
                  <div key={dayName}>
                    <h3 className="sub-heading">{dayName}</h3>
                    <ul className="topic-list">
                      {dayItems.map((i) => (
                        <li key={i.id} className="topic">
                          <div className="topic-main">
                            <strong>{exName(i.exercise_id)}</strong>{' '}
                            <span className="muted">{i.target_sets ? `${i.target_sets} set` : ''}{i.target_reps ? ` × ${i.target_reps} tekrar` : ''}</span>
                          </div>
                          <Button variant="ghost" disabled={busyId === i.id} aria-label={`${exName(i.exercise_id)} öğesini programdan kaldır`}
                            onClick={() => void guarded(i.id, () => sport.removeItem(i.id), 'Öğe kaldırılamadı.')}>Kaldır</Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        )}
      </li>
    );
  }

  const editingDays = form && form !== 'new' ? Array.from(new Set((itemsByProgram.get(form.id) ?? []).map((i) => i.weekday))) : [];

  return (
    <>
      <div className="page-head">
        <h2>Programlar</h2>
        <Button onClick={() => setForm('new')}>Yeni program</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni program' : 'Programı düzenle'}>
          <ProgramForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} daysWithItems={editingDays} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {programs.length === 0 ? (
        <Card><EmptyState title="Henüz program yok" description="Haftalık antrenman programı oluştur: hangi gün hangi egzersizler, hangi günler dinlenme." action={<Button onClick={() => setForm('new')}>Yeni program</Button>} /></Card>
      ) : (
        <>
          <ul className="subject-list">{active.map(renderProgram)}</ul>
          {archived.length > 0 && (
            <>
              <h3 className="section-title"><button type="button" className="link-btn" aria-expanded={showArchived} onClick={() => setShowArchived((s) => !s)}>Arşiv ({archived.length}) {showArchived ? '▾' : '▸'}</button></h3>
              {showArchived && <ul className="subject-list">{archived.map(renderProgram)}</ul>}
            </>
          )}
        </>
      )}
    </>
  );
}

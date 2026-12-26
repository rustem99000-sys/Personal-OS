import { useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { descendantIds } from './goalLogic';
import { validateGoalForm, validateProjectForm } from './goalValidation';
import type { GoalFormErrors, GoalFormValues, ProjectFormErrors, ProjectFormValues } from './goalValidation';
import { HORIZON_LABELS, PROJECT_PRIORITY_LABELS, STATUS_LABELS } from './types';
import type { Goal, GoalInput, Project, ProjectInput } from './types';

export function GoalForm({ initial, goals, projects, onSubmit, onCancel }: {
  initial?: Goal; goals: Goal[]; projects: Project[]; onSubmit: (input: GoalInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState<GoalFormValues>({
    title: initial?.title ?? '', category: initial?.category ?? '', horizon: initial?.horizon ?? 'short',
    startDate: initial?.start_date ?? '', endDate: initial?.end_date ?? '', progress: String(initial?.progress_percent ?? 0),
    parentId: initial?.parent_goal_id ?? '', projectId: initial?.project_id ?? '', completed: initial ? initial.completed_at !== null : false,
  });
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof GoalFormValues>(k: K, v: GoalFormValues[K]) => setValues((p) => ({ ...p, [k]: v }));

  const blocked = initial ? descendantIds(goals, initial.id) : new Set<string>();
  const parentOptions = goals.filter((g) => g.id !== initial?.id && !blocked.has(g.id));

  async function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateGoalForm(values, initial?.id ?? null, goals);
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
    <form onSubmit={handle} noValidate aria-label={initial ? 'Hedefi düzenle' : 'Yeni hedef'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Hedef" value={values.title} maxLength={200} onChange={(e) => set('title', e.target.value)} error={errors.title} autoFocus />
      <div className="form-row">
        <SelectField label="Vade" value={values.horizon} onChange={(e) => set('horizon', e.target.value)} error={errors.horizon}>
          {Object.entries(HORIZON_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
        <Field label="Kategori" value={values.category} maxLength={50} onChange={(e) => set('category', e.target.value)} error={errors.category} />
      </div>
      <div className="form-row">
        <Field label="Başlangıç tarihi" type="date" value={values.startDate} onChange={(e) => set('startDate', e.target.value)} />
        <Field label="Bitiş tarihi" type="date" value={values.endDate} onChange={(e) => set('endDate', e.target.value)} error={errors.endDate} hint="Takvimde görünür." />
      </div>
      <div className="form-row">
        <SelectField label="Üst hedef (isteğe bağlı)" value={values.parentId} onChange={(e) => set('parentId', e.target.value)} error={errors.parentId}>
          <option value="">Üst hedef yok</option>
          {parentOptions.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
        </SelectField>
        <SelectField label="Proje (isteğe bağlı)" value={values.projectId} onChange={(e) => set('projectId', e.target.value)}>
          <option value="">Projeye bağlı değil</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </SelectField>
      </div>
      <Field label="Elle ilerleme (%)" type="number" inputMode="numeric" min={0} max={100} value={values.progress} onChange={(e) => set('progress', e.target.value)} error={errors.progress}
        hint="Hedefe bağlı görev veya alt hedef varsa ilerleme onlardan otomatik hesaplanır; bu alan yalnızca bağlantısı olmayan hedeflerde kullanılır." />
      <label className="radio"><input type="checkbox" checked={values.completed} onChange={(e) => set('completed', e.target.checked)} /> Tamamlandı</label>
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Hedefi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function ProjectForm({ initial, onSubmit, onCancel }: { initial?: Project; onSubmit: (input: ProjectInput) => Promise<void>; onCancel: () => void }) {
  const [values, setValues] = useState<ProjectFormValues>({
    name: initial?.name ?? '', description: initial?.description ?? '', status: initial?.status ?? 'active', priority: String(initial?.priority ?? 2),
    startDate: initial?.start_date ?? '', endDate: initial?.end_date ?? '', notes: initial?.notes ?? '',
  });
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProjectFormValues>(k: K, v: ProjectFormValues[K]) => setValues((p) => ({ ...p, [k]: v }));

  async function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateProjectForm(values);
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
    <form onSubmit={handle} noValidate aria-label={initial ? 'Projeyi düzenle' : 'Yeni proje'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Proje adı" value={values.name} maxLength={150} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
      <TextAreaField label="Açıklama" value={values.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      <div className="form-row">
        <SelectField label="Durum" value={values.status} onChange={(e) => set('status', e.target.value)} error={errors.status}>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
        <SelectField label="Öncelik" value={values.priority} onChange={(e) => set('priority', e.target.value)} error={errors.priority}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{PROJECT_PRIORITY_LABELS[n]}</option>)}
        </SelectField>
      </div>
      <div className="form-row">
        <Field label="Başlangıç tarihi" type="date" value={values.startDate} onChange={(e) => set('startDate', e.target.value)} />
        <Field label="Bitiş tarihi" type="date" value={values.endDate} onChange={(e) => set('endDate', e.target.value)} error={errors.endDate} />
      </div>
      <TextAreaField label="Proje notları" value={values.notes} onChange={(e) => set('notes', e.target.value)} error={errors.notes} />
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Projeyi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

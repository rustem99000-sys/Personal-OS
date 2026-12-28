import { useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { RECURRENCE_LABELS } from '../../lib/dates';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { validateTaskForm } from './taskValidation';
import type { TaskFormErrors, TaskFormValues } from './taskValidation';
import { PRIORITY_LABELS } from './types';
import type { Task, TaskInput } from './types';
import type { Goal, Project } from '../goals/types';

interface Props {
  initial?: Task;
  goals?: Goal[];
  projects?: Project[];
  onSubmit: (input: TaskInput) => Promise<void>;
  onCancel: () => void;
}

function toValues(task?: Task): TaskFormValues {
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    category: task?.category ?? '',
    priority: String(task?.priority ?? 2),
    startDate: task?.start_date ?? '',
    dueDate: task?.due_date ?? '',
    recurrence: task?.recurrence_rule ?? '',
    tags: task?.tags.join(', ') ?? '',
    goalId: task?.goal_id ?? '',
    projectId: task?.project_id ?? '',
  };
}

export function TaskForm({ initial, goals = [], projects = [], onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<TaskFormValues>(() => toValues(initial));
  const [errors, setErrors] = useState<TaskFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  function set<K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateTaskForm(values);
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
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Görevi düzenle' : 'Yeni görev'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Başlık" value={values.title} maxLength={200} onChange={(e) => set('title', e.target.value)} error={errors.title} autoFocus />
      <TextAreaField label="Açıklama" value={values.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      <div className="form-row">
        <SelectField label="Öncelik" value={values.priority} onChange={(e) => set('priority', e.target.value)}>
          {[1, 2, 3, 4].map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
        </SelectField>
        <Field label="Kategori" value={values.category} maxLength={50} onChange={(e) => set('category', e.target.value)} error={errors.category} />
      </div>
      <div className="form-row">
        <Field label="Başlangıç tarihi" type="date" value={values.startDate} onChange={(e) => set('startDate', e.target.value)} error={errors.startDate} />
        <Field label="Son tarih" type="date" value={values.dueDate} onChange={(e) => set('dueDate', e.target.value)} error={errors.dueDate} />
      </div>
      <div className="form-row">
        <SelectField label="Tekrar" value={values.recurrence} onChange={(e) => set('recurrence', e.target.value)} error={errors.recurrence}>
          <option value="">Tekrarlama</option>
          {Object.entries(RECURRENCE_LABELS).map(([rule, label]) => <option key={rule} value={rule}>{label}</option>)}
        </SelectField>
        <Field label="Etiketler" value={values.tags} onChange={(e) => set('tags', e.target.value)} error={errors.tags} hint="Virgülle ayır." />
      </div>
      {(goals.length > 0 || projects.length > 0) && (
        <div className="form-row">
          <SelectField label="Hedef (isteğe bağlı)" value={values.goalId} onChange={(e) => set('goalId', e.target.value)}>
            <option value="">Hedefe bağlı değil</option>
            {goals.filter((g) => g.completed_at === null || g.id === values.goalId).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </SelectField>
          <SelectField label="Proje (isteğe bağlı)" value={values.projectId} onChange={(e) => set('projectId', e.target.value)}>
            <option value="">Projeye bağlı değil</option>
            {projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled' || p.id === values.projectId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </SelectField>
        </div>
      )}
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Görevi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

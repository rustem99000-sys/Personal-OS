import { useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { validateJournalForm, validateNoteForm } from './noteValidation';
import type { JournalFormErrors, NoteFormErrors, NoteFormValues } from './noteValidation';
import type { Project } from '../goals/types';
import type { Task } from '../tasks/types';
import type { JournalEntry, JournalInput, Note, NoteInput } from './types';

export function NoteForm({ initial, tasks, projects, categories, onSubmit, onCancel }: {
  initial?: Note; tasks: Task[]; projects: Project[]; categories: string[]; onSubmit: (i: NoteInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState<NoteFormValues>({
    title: initial?.title ?? '', content: initial?.content ?? '', category: initial?.category ?? '', tags: initial?.tags.join(', ') ?? '',
    pinned: initial?.pinned ?? false, taskId: initial?.task_id ?? '', projectId: initial?.project_id ?? '',
  });
  const [errors, setErrors] = useState<NoteFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof NoteFormValues>(k: K, v: NoteFormValues[K]) => setValues((p) => ({ ...p, [k]: v }));

  async function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateNoteForm(values);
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
    <form onSubmit={handle} noValidate aria-label={initial ? 'Notu düzenle' : 'Yeni not'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Başlık" value={values.title} maxLength={200} onChange={(e) => set('title', e.target.value)} error={errors.title} autoFocus />
      <TextAreaField label="İçerik" rows={8} value={values.content} onChange={(e) => set('content', e.target.value)} error={errors.content} />
      <div className="form-row">
        <Field label="Kategori" list="note-categories" value={values.category} maxLength={50} onChange={(e) => set('category', e.target.value)} error={errors.category} />
        <Field label="Etiketler" value={values.tags} onChange={(e) => set('tags', e.target.value)} error={errors.tags} hint="Virgülle ayır." />
      </div>
      <datalist id="note-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="form-row">
        <SelectField label="İlgili görev (isteğe bağlı)" value={values.taskId} onChange={(e) => set('taskId', e.target.value)}>
          <option value="">Görev seçilmedi</option>
          {tasks.filter((t) => t.completed_at === null || t.id === values.taskId).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </SelectField>
        <SelectField label="İlgili proje (isteğe bağlı)" value={values.projectId} onChange={(e) => set('projectId', e.target.value)}>
          <option value="">Proje seçilmedi</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </SelectField>
      </div>
      <label className="radio"><input type="checkbox" checked={values.pinned} onChange={(e) => set('pinned', e.target.checked)} /> Sabitle</label>
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Notu ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function JournalForm({ initial, defaultDate, onSubmit, onCancel }: {
  initial?: JournalEntry; defaultDate: string; onSubmit: (i: JournalInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState({ date: initial?.entry_date ?? defaultDate, title: initial?.title ?? '', content: initial?.content ?? '', tags: initial?.tags.join(', ') ?? '' });
  const [errors, setErrors] = useState<JournalFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateJournalForm(values);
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
    <form onSubmit={handle} noValidate aria-label={initial ? 'Günlük yazısını düzenle' : 'Yeni günlük yazısı'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Tarih" type="date" value={values.date} onChange={(e) => setValues((p) => ({ ...p, date: e.target.value }))} error={errors.date} />
        <Field label="Başlık (isteğe bağlı)" value={values.title} maxLength={200} onChange={(e) => setValues((p) => ({ ...p, title: e.target.value }))} error={errors.title} />
      </div>
      <TextAreaField label="Yazı" rows={10} value={values.content} onChange={(e) => setValues((p) => ({ ...p, content: e.target.value }))} error={errors.content} autoFocus />
      <Field label="Etiketler" value={values.tags} onChange={(e) => setValues((p) => ({ ...p, tags: e.target.value }))} error={errors.tags} hint="Virgülle ayır." />
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Yazıyı ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

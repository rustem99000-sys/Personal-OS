import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { formatDate } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { topicProgress, topicsNeedingReview } from './educationLogic';
import { validateSubjectForm, validateTopicForm } from './educationValidation';
import type { SubjectFormErrors, TopicFormErrors, TopicFormValues } from './educationValidation';
import { DEFAULT_SUBJECTS, DIFFICULTY_LABELS, SCOPE_LABELS, STATUS_LABELS } from './types';
import type { Subject, SubjectInput, Topic, TopicInput, TopicStatus } from './types';
import type { EducationApi } from './useEducation';

function SubjectForm({ initial, onSubmit, onCancel }: { initial?: Subject; onSubmit: (i: SubjectInput) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [scope, setScope] = useState<string>(initial?.exam_scope ?? 'both');
  const [errors, setErrors] = useState<SubjectFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateSubjectForm({ name, scope });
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
    <form onSubmit={submit} noValidate aria-label={initial ? 'Dersi düzenle' : 'Yeni ders'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Ders adı" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} error={errors.name} autoFocus />
        <SelectField label="Sınav" value={scope} onChange={(e) => setScope(e.target.value)} error={errors.scope}>
          {Object.entries(SCOPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
      </div>
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Dersi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

function TopicForm({ initial, subjectId, onSubmit, onCancel }: { initial?: Topic; subjectId: string; onSubmit: (i: TopicInput) => Promise<void>; onCancel: () => void }) {
  const [values, setValues] = useState<TopicFormValues>({
    name: initial?.name ?? '',
    status: initial?.status ?? 'not_started',
    difficulty: initial?.difficulty ? String(initial.difficulty) : '',
    needsReview: initial?.needs_review ?? false,
    notes: initial?.notes ?? '',
  });
  const [errors, setErrors] = useState<TopicFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  function set<K extends keyof TopicFormValues>(key: K, value: TopicFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateTopicForm(values, subjectId);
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
    <form onSubmit={submit} noValidate aria-label={initial ? 'Konuyu düzenle' : 'Yeni konu'} className="topic-form">
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Konu adı" value={values.name} maxLength={150} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
      <div className="form-row">
        <SelectField label="Durum" value={values.status} onChange={(e) => set('status', e.target.value)} error={errors.status}>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
        <SelectField label="Zorluk" value={values.difficulty} onChange={(e) => set('difficulty', e.target.value)} error={errors.difficulty}>
          <option value="">Belirtilmedi</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} – {DIFFICULTY_LABELS[n]}</option>)}
        </SelectField>
      </div>
      <label className="radio">
        <input type="checkbox" checked={values.needsReview} onChange={(e) => set('needsReview', e.target.checked)} /> Tekrar edilmesi gerekiyor
      </label>
      <TextAreaField label="Notlar" value={values.notes} onChange={(e) => set('notes', e.target.value)} error={errors.notes} />
      <div className="form-actions">
        <Button type="submit" loading={busy}>{initial ? 'Kaydet' : 'Konuyu ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function SubjectsTab({ edu, tz }: { edu: EducationApi; tz: string }) {
  const toast = useToast();
  const { subjects, topics, sessions } = edu;
  const [subjectForm, setSubjectForm] = useState<Subject | 'new' | null>(null);
  const [topicForm, setTopicForm] = useState<{ subjectId: string; topic?: Topic } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const topicsBySubject = useMemo(() => {
    const map = new Map<string, Topic[]>();
    for (const t of topics) {
      const list = map.get(t.subject_id);
      if (list) list.push(t);
      else map.set(t.subject_id, [t]);
    }
    return map;
  }, [topics]);

  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? '';
  const review = useMemo(() => topicsNeedingReview(topics), [topics]);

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

  async function saveSubject(input: SubjectInput) {
    if (subjectForm === 'new') {
      await edu.addSubjects([input]);
      toast.push('success', 'Ders eklendi.');
    } else if (subjectForm) {
      await edu.editSubject(subjectForm.id, input);
      toast.push('success', 'Ders güncellendi.');
    }
    setSubjectForm(null);
  }

  async function saveTopic(input: TopicInput) {
    if (topicForm?.topic) {
      await edu.editTopic(topicForm.topic.id, input);
      toast.push('success', 'Konu güncellendi.');
    } else {
      await edu.addTopic(input);
      toast.push('success', 'Konu eklendi.');
    }
    setTopicForm(null);
  }

  function deleteSubject(s: Subject) {
    const topicCount = topicsBySubject.get(s.id)?.length ?? 0;
    const sessionCount = sessions.filter((x) => x.subject_id === s.id).length;
    const msg = `"${s.name}" dersi, ${topicCount} konusu ve ${sessionCount} çalışma kaydı kalıcı olarak silinecek (bu derse ait deneme netleri de silinir). Devam edilsin mi?`;
    if (!window.confirm(msg)) return;
    void guarded(s.id, async () => {
      await edu.removeSubject(s.id);
      toast.push('success', 'Ders silindi.');
    }, 'Ders silinemedi.');
  }

  function deleteTopic(t: Topic) {
    if (!window.confirm(`"${t.name}" konusu silinecek. Bu konuya bağlı çalışma kayıtların silinmez, konusuz kalır. Devam edilsin mi?`)) return;
    void guarded(t.id, async () => {
      await edu.removeTopic(t.id);
      toast.push('success', 'Konu silindi.');
    }, 'Konu silinemedi.');
  }

  function addDefaults() {
    void guarded('defaults', async () => {
      await edu.addSubjects(DEFAULT_SUBJECTS);
      toast.push('success', 'Varsayılan dersler eklendi. Sınav kapsamlarını dilediğin gibi düzenleyebilirsin.');
    }, 'Dersler eklenemedi.');
  }

  if (subjects.length === 0 && !subjectForm) {
    return (
      <Card>
        <EmptyState
          title="Henüz ders eklemedin"
          description="Derslerini ve konularını ekleyerek takibe başla. İstersen yaygın YKS derslerini tek tıkla ekleyebilirsin."
          action={
            <div className="form-actions" style={{ justifyContent: 'center' }}>
              <Button onClick={addDefaults} loading={busyId === 'defaults'}>Varsayılan dersleri ekle</Button>
              <Button variant="secondary" onClick={() => setSubjectForm('new')}>Kendi dersimi ekle</Button>
            </div>
          }
        />
      </Card>
    );
  }

  return (
    <>
      <div className="page-head">
        <h2>Dersler</h2>
        <Button variant="secondary" onClick={() => setSubjectForm('new')}>Ders ekle</Button>
      </div>

      {subjectForm && (
        <Card title={subjectForm === 'new' ? 'Yeni ders' : 'Dersi düzenle'}>
          <SubjectForm key={subjectForm === 'new' ? 'new' : subjectForm.id} initial={subjectForm === 'new' ? undefined : subjectForm} onSubmit={saveSubject} onCancel={() => setSubjectForm(null)} />
        </Card>
      )}

      {review.length > 0 && (
        <Card title={`Tekrar edilecek konular (${review.length})`}>
          <ul className="review-list">
            {review.map((t) => (
              <li key={t.id}>
                <strong>{t.name}</strong> <span className="muted">· {subjectName(t.subject_id)}{t.last_studied_at ? ` · son çalışma ${formatDate(utcToZoned(Date.parse(t.last_studied_at), tz).date)}` : ''}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ul className="subject-list">
        {subjects.map((s) => {
          const list = topicsBySubject.get(s.id) ?? [];
          const prog = topicProgress(list);
          const open = expanded === s.id;
          return (
            <li key={s.id} className="subject">
              <div className="habit-head">
                <button type="button" className="task-title" aria-expanded={open} onClick={() => setExpanded(open ? null : s.id)}>{s.name}</button>
                <div className="task-meta">
                  <span className="badge">{SCOPE_LABELS[s.exam_scope]}</span>
                  <span className="badge">{prog.total} konu</span>
                </div>
              </div>
              <div className="subject-progress">
                {prog.percent === null ? (
                  <span className="muted">Henüz konu eklenmedi.</span>
                ) : (
                  <>
                    <progress max={prog.total} value={prog.completed} aria-label={`${s.name} konu tamamlama`} />
                    <span>{prog.completed}/{prog.total} tamamlandı (%{prog.percent})</span>
                  </>
                )}
              </div>
              <div className="task-actions">
                <Button variant="secondary" onClick={() => { setExpanded(s.id); setTopicForm({ subjectId: s.id }); }}>Konu ekle</Button>
                <Button variant="secondary" onClick={() => setSubjectForm(s)} disabled={busyId === s.id}>Düzenle</Button>
                <Button variant="secondary" onClick={() => deleteSubject(s)} disabled={busyId === s.id}>Sil</Button>
              </div>

              {open && (
                <div className="habit-detail">
                  {topicForm && topicForm.subjectId === s.id && (
                    <Card title={topicForm.topic ? 'Konuyu düzenle' : 'Yeni konu'}>
                      <TopicForm key={topicForm.topic?.id ?? 'new'} initial={topicForm.topic} subjectId={s.id} onSubmit={saveTopic} onCancel={() => setTopicForm(null)} />
                    </Card>
                  )}
                  {list.length === 0 ? (
                    <p className="muted">Bu derse henüz konu eklenmedi.</p>
                  ) : (
                    <ul className="topic-list">
                      {list.map((t) => (
                        <li key={t.id} className="topic">
                          <div className="topic-main">
                            <strong>{t.name}</strong>
                            <div className="task-meta">
                              {t.difficulty && <span className="badge">Zorluk: {DIFFICULTY_LABELS[t.difficulty]}</span>}
                              {t.last_studied_at && <span className="badge">Son çalışma: {formatDate(utcToZoned(Date.parse(t.last_studied_at), tz).date)}</span>}
                            </div>
                            {t.notes && <p className="task-desc muted">{t.notes}</p>}
                          </div>
                          <div className="topic-controls">
                            <SelectField
                              label="Durum"
                              value={t.status}
                              disabled={busyId === t.id}
                              onChange={(e) => void guarded(t.id, () => edu.editTopic(t.id, { status: e.target.value as TopicStatus }), 'Durum güncellenemedi.')}
                            >
                              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </SelectField>
                            <Button
                              variant={t.needs_review ? 'primary' : 'secondary'}
                              aria-pressed={t.needs_review}
                              disabled={busyId === t.id}
                              onClick={() => void guarded(t.id, () => edu.editTopic(t.id, { needs_review: !t.needs_review }), 'Tekrar işareti güncellenemedi.')}
                            >
                              Tekrar
                            </Button>
                            <Button variant="secondary" onClick={() => setTopicForm({ subjectId: s.id, topic: t })} disabled={busyId === t.id}>Düzenle</Button>
                            <Button variant="secondary" onClick={() => deleteTopic(t)} disabled={busyId === t.id}>Sil</Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

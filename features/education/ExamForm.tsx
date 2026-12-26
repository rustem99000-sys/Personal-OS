import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { formatNet, netOf } from './examLogic';
import type { ExamRow } from './examLogic';
import { MAX_PER_SUBJECT, validateExamForm } from './examValidation';
import type { ExamFormErrors, ExamFormValues, ExamRowValues } from './examValidation';
import type { ExamInput, Subject } from './types';

interface Props {
  subjects: Subject[];
  initial?: ExamRow;
  defaultDate: string;
  onSubmit: (input: ExamInput) => Promise<void>;
  onCancel: () => void;
}

const EMPTY_ROW: ExamRowValues = { correct: '', wrong: '', blank: '' };

function toValues(defaultDate: string, initial?: ExamRow): ExamFormValues {
  const rows: Record<string, ExamRowValues> = {};
  for (const it of initial?.items ?? []) {
    rows[it.subject_id] = { correct: String(it.correct), wrong: String(it.wrong), blank: String(it.blank) };
  }
  return {
    type: initial?.exam.exam_type ?? 'TYT',
    name: initial?.exam.name ?? '',
    date: initial?.exam.taken_on ?? defaultDate,
    notes: initial?.exam.notes ?? '',
    rows,
  };
}

function rowNet(r: ExamRowValues | undefined): number | null {
  if (!r || (r.correct.trim() === '' && r.wrong.trim() === '')) return null;
  const c = r.correct.trim() === '' ? 0 : Number(r.correct);
  const w = r.wrong.trim() === '' ? 0 : Number(r.wrong);
  if (!Number.isFinite(c) || !Number.isFinite(w)) return null;
  return netOf(c, w);
}

export function ExamForm({ subjects, initial, defaultDate, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<ExamFormValues>(() => toValues(defaultDate, initial));
  const [errors, setErrors] = useState<ExamFormErrors>({ rows: {} });
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const available = useMemo(
    () => subjects.filter((s) => s.exam_scope === 'both' || s.exam_scope === values.type),
    [subjects, values.type],
  );
  // Düzenlerken, sınav türü sonradan değişse bile kayıtlı derslerin satırları görünür kalır.
  const shown = useMemo(() => {
    const ids = new Set(available.map((s) => s.id));
    const extra = subjects.filter((s) => !ids.has(s.id) && values.rows[s.id]);
    return [...available, ...extra];
  }, [available, subjects, values.rows]);

  const total = useMemo(() => {
    let sum = 0;
    let any = false;
    for (const s of shown) {
      const n = rowNet(values.rows[s.id]);
      if (n !== null) {
        sum += n;
        any = true;
      }
    }
    return any ? sum : null;
  }, [shown, values.rows]);

  function setRow(id: string, key: keyof ExamRowValues, value: string) {
    setValues((prev) => ({ ...prev, rows: { ...prev.rows, [id]: { ...(prev.rows[id] ?? EMPTY_ROW), [key]: value } } }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateExamForm(values, shown.map((s) => s.id));
    setErrors(found);
    setFormError(undefined);
    if (!input) return;
    setBusy(true);
    try {
      await onSubmit({ ...input, id: initial?.exam.id ?? null });
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={initial ? 'Denemeyi düzenle' : 'Yeni deneme'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <SelectField label="Sınav" value={values.type} onChange={(e) => setValues((p) => ({ ...p, type: e.target.value }))} error={errors.type}>
          <option value="TYT">TYT</option>
          <option value="AYT">AYT</option>
        </SelectField>
        <Field label="Tarih" type="date" value={values.date} onChange={(e) => setValues((p) => ({ ...p, date: e.target.value }))} error={errors.date} />
        <Field label="Ad (isteğe bağlı)" value={values.name} maxLength={100} onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))} error={errors.name} />
      </div>

      {shown.length === 0 ? (
        <p className="form-error" role="alert">{values.type} için uygun ders yok. Önce "Dersler ve konular" sekmesinden ders ekle veya bir dersin sınav kapsamını güncelle.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table exam-table">
            <thead>
              <tr><th scope="col">Ders</th><th scope="col">Doğru</th><th scope="col">Yanlış</th><th scope="col">Boş</th><th scope="col">Net</th></tr>
            </thead>
            <tbody>
              {shown.map((s) => {
                const r = values.rows[s.id] ?? EMPTY_ROW;
                const n = rowNet(values.rows[s.id]);
                const err = errors.rows[s.id];
                return (
                  <tr key={s.id}>
                    <th scope="row">{s.name}{err && <span className="error" role="alert"> {err}</span>}</th>
                    {(['correct', 'wrong', 'blank'] as const).map((k) => (
                      <td key={k}>
                        <input
                          type="number" inputMode="numeric" min={0} max={MAX_PER_SUBJECT}
                          className="num-input" value={r[k]}
                          aria-label={`${s.name} ${k === 'correct' ? 'doğru' : k === 'wrong' ? 'yanlış' : 'boş'}`}
                          aria-invalid={err ? true : undefined}
                          onChange={(e) => setRow(s.id, k, e.target.value)}
                        />
                      </td>
                    ))}
                    <td><strong>{n === null ? '—' : formatNet(n)}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="exam-total" aria-live="polite">Toplam net: <strong>{total === null ? '—' : formatNet(total)}</strong> <span className="muted">(net = doğru − yanlış/4)</span></p>
      {errors.items && <p className="error" role="alert">{errors.items}</p>}
      <TextAreaField label="Not" value={values.notes} onChange={(e) => setValues((p) => ({ ...p, notes: e.target.value }))} error={errors.notes} />
      <p className="hint">Sonuç girmediğin dersler kaydedilmez. Değerler 0–{MAX_PER_SUBJECT} arasında tam sayı olmalı.</p>
      <div className="form-actions">
        <Button type="submit" loading={busy} disabled={shown.length === 0}>{initial ? 'Kaydet' : 'Denemeyi ekle'}</Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

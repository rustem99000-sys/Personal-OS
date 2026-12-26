import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { BarChart } from './EduCharts';
import { formatDuration, subjectStats, todayAndWeek } from './educationLogic';
import { buildExamRows, dailySeries, formatNet, goalProgress } from './examLogic';
import { validateGoalsForm } from './examValidation';
import type { GoalsFormErrors, GoalsFormValues } from './examValidation';
import type { EducationApi } from './useEducation';
import { shortWeekday } from '../habits/habitLogic';

function GoalsForm({ edu, onDone }: { edu: EducationApi; onDone: () => void }) {
  const toast = useToast();
  const g = edu.goals;
  const [values, setValues] = useState<GoalsFormValues>({
    daily: g.daily_minutes ? String(g.daily_minutes) : '',
    weekly: g.weekly_minutes ? String(g.weekly_minutes) : '',
    tyt: g.target_net_tyt ? String(g.target_net_tyt) : '',
    ayt: g.target_net_ayt ? String(g.target_net_ayt) : '',
  });
  const [errors, setErrors] = useState<GoalsFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { errors: found, goals } = validateGoalsForm(values);
    setErrors(found);
    setFormError(undefined);
    if (!goals) return;
    setBusy(true);
    try {
      await edu.updateGoals(goals);
      toast.push('success', 'Hedefler kaydedildi.');
      onDone();
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Eğitim hedefleri">
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Günlük çalışma hedefi (dk)" type="number" inputMode="numeric" min={1} value={values.daily} onChange={(e) => setValues((p) => ({ ...p, daily: e.target.value }))} error={errors.daily} />
        <Field label="Haftalık çalışma hedefi (dk)" type="number" inputMode="numeric" min={1} value={values.weekly} onChange={(e) => setValues((p) => ({ ...p, weekly: e.target.value }))} error={errors.weekly} />
      </div>
      <div className="form-row">
        <Field label="TYT hedef net" type="number" inputMode="decimal" step="0.25" min={0} value={values.tyt} onChange={(e) => setValues((p) => ({ ...p, tyt: e.target.value }))} error={errors.tyt} />
        <Field label="AYT hedef net" type="number" inputMode="decimal" step="0.25" min={0} value={values.ayt} onChange={(e) => setValues((p) => ({ ...p, ayt: e.target.value }))} error={errors.ayt} />
      </div>
      <p className="hint">İstemediğin hedefi boş bırak. Hedefler yalnızca sana ait ayarlarda saklanır.</p>
      <div className="form-actions">
        <Button type="submit" loading={busy}>Kaydet</Button>
        <Button variant="secondary" onClick={onDone} disabled={busy}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function SummaryTab({ edu, tz, today }: { edu: EducationApi; tz: string; today: string }) {
  const [editingGoals, setEditingGoals] = useState(false);
  const totals = useMemo(() => todayAndWeek(edu.sessions, today, tz), [edu.sessions, today, tz]);
  const rows = useMemo(() => buildExamRows(edu.exams, edu.examItems), [edu.exams, edu.examItems]);
  const progress = useMemo(() => goalProgress(edu.goals, totals.today, totals.week, rows), [edu.goals, totals, rows]);
  const series = useMemo(() => dailySeries(edu.sessions, today, tz, 7), [edu.sessions, today, tz]);
  const stats = useMemo(() => subjectStats(edu.subjects, edu.sessions).filter((s) => s.sessions > 0), [edu.subjects, edu.sessions]);
  const hasGoals = Object.keys(edu.goals).length > 0;

  return (
    <>
      <Card title="Hedefler">
        {editingGoals ? (
          <GoalsForm edu={edu} onDone={() => setEditingGoals(false)} />
        ) : (
          <>
            {!hasGoals ? (
              <p className="muted">Henüz hedef belirlemedin.</p>
            ) : (
              <ul className="goal-list">
                {progress.map((p) => (
                  <li key={p.key}>
                    <div className="goal-head">
                      <strong>{p.label}</strong>
                      <span>
                        {p.current === null ? 'Henüz deneme yok' : `${p.unit === 'net' ? formatNet(p.current) : p.current} / ${formatNet(p.target)} ${p.unit}`}
                        {p.percent !== null ? ` (%${p.percent})` : ''}
                      </span>
                    </div>
                    {p.percent !== null && <progress max={100} value={p.percent} aria-label={p.label} />}
                  </li>
                ))}
              </ul>
            )}
            <Button variant="secondary" onClick={() => setEditingGoals(true)}>{hasGoals ? 'Hedefleri düzenle' : 'Hedef belirle'}</Button>
          </>
        )}
      </Card>

      <Card title="Son 7 gün çalışma süresi">
        <BarChart
          ariaLabel="Son 7 günün çalışma süresi (dakika)"
          bars={series.map((d) => ({ key: d.date, label: shortWeekday(d.date), value: d.seconds, caption: formatDuration(d.seconds) }))}
        />
      </Card>

      <Card title="Ders bazlı performans">
        {stats.length === 0 ? (
          <p className="muted">Henüz çalışma kaydı yok.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th scope="col">Ders</th><th scope="col">Süre</th><th scope="col">Soru</th><th scope="col">Doğruluk</th></tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.subjectId}>
                    <th scope="row">{s.name}</th>
                    <td>{formatDuration(s.seconds)}</td>
                    <td>{s.questions}</td>
                    <td>{s.accuracy === null ? '—' : `%${s.accuracy}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

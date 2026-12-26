import { useMemo, useState } from 'react';
import { formatDate } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { WorkoutForm } from './WorkoutForm';
import { formatKg, planForDay, weekdayOf } from './sportLogic';
import type { WorkoutRow } from './sportLogic';
import { WEEKDAY_NAMES } from './types';
import type { ProgramItem, WorkoutInput } from './types';
import type { SportApi } from './useSport';

const PAGE = 30;

export function WorkoutsTab({ sport, rows, today }: { sport: SportApi; rows: WorkoutRow[]; today: string }) {
  const toast = useToast();
  const { exercises, programs, items } = sport;
  const [form, setForm] = useState<{ initial?: WorkoutRow; prefill?: { programId: string; items: ProgramItem[] } } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);

  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Silinmiş egzersiz';
  const programName = (id: string | null) => (id ? programs.find((p) => p.id === id)?.name ?? null : null);
  const weekday = weekdayOf(today);
  const plans = useMemo(
    () => programs.filter((p) => p.archived_at === null).map((p) => ({ program: p, plan: planForDay(p, items, weekday) })).filter((x) => x.plan.rest || x.plan.items.length > 0),
    [programs, items, weekday],
  );

  async function save(input: WorkoutInput) {
    await sport.saveWorkout(input);
    toast.push('success', input.id ? 'Antrenman güncellendi.' : 'Antrenman kaydedildi.');
    setForm(null);
  }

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

  function remove(r: WorkoutRow) {
    if (!window.confirm('Bu antrenman ve setleri kalıcı olarak silinecek. Devam edilsin mi?')) return;
    void guarded(r.workout.id, async () => {
      await sport.removeWorkout(r.workout.id);
      toast.push('success', 'Antrenman silindi.');
    }, 'Antrenman silinemedi.');
  }

  return (
    <>
      <div className="page-head">
        <h2>Antrenmanlar</h2>
        <Button onClick={() => setForm({})}>Yeni antrenman</Button>
      </div>

      {plans.length > 0 && (
        <Card title={`Bugünün planı · ${WEEKDAY_NAMES[weekday - 1]}`}>
          <ul className="review-list">
            {plans.map(({ program, plan }) => (
              <li key={program.id}>
                <strong>{program.name}</strong>
                {plan.rest ? (
                  <span className="muted"> · Dinlenme günü</span>
                ) : (
                  <>
                    <span className="muted"> · {plan.items.map((i) => `${exName(i.exercise_id)}${i.target_sets ? ` ${i.target_sets}${i.target_reps ? `×${i.target_reps}` : ' set'}` : ''}`).join(', ')}</span>
                    <div><Button variant="secondary" onClick={() => setForm({ prefill: { programId: program.id, items: plan.items } })}>Bu planla antrenman başlat</Button></div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {form && (
        <Card title={form.initial ? 'Antrenmanı düzenle' : 'Yeni antrenman'}>
          <WorkoutForm
            key={form.initial?.workout.id ?? (form.prefill ? `plan-${form.prefill.programId}` : 'new')}
            exercises={exercises}
            programs={programs}
            initial={form.initial}
            prefill={form.prefill}
            defaultDate={today}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        </Card>
      )}

      {rows.length === 0 ? (
        <Card><EmptyState title="Henüz antrenman yok" description="İlk antrenmanını kaydederek takibe başla." action={<Button onClick={() => setForm({})}>Yeni antrenman</Button>} /></Card>
      ) : (
        <>
          <ul className="session-list">
            {rows.slice(0, visible).map((r) => {
              const open = expanded === r.workout.id;
              const prog = programName(r.workout.program_id);
              return (
                <li key={r.workout.id} className="session">
                  <div className="session-main">
                    <button type="button" className="task-title" aria-expanded={open} onClick={() => setExpanded(open ? null : r.workout.id)}>{r.workout.name ?? 'Antrenman'}</button>
                    <div className="task-meta">
                      <span className="badge">{formatDate(r.workout.performed_on)}</span>
                      <span className={r.completed ? 'badge' : 'badge badge-p3'}>{r.completed ? 'Tamamlandı' : 'Planlandı'}</span>
                      {prog && <span className="badge">{prog}</span>}
                      {r.workout.duration_minutes && <span className="badge">{r.workout.duration_minutes} dk</span>}
                      <span className="badge">{r.exerciseIds.length} egzersiz · {r.setCount} set · {r.repCount} tekrar</span>
                      {r.volumeH > 0 && <span className="badge">Hacim: {formatKg(r.volumeH)}</span>}
                    </div>
                    {open && (
                      <div className="habit-detail">
                        {r.workout.notes && <p className="task-desc muted">{r.workout.notes}</p>}
                        {r.exerciseIds.length === 0 && <p className="muted">Bu antrenmanda set yok.</p>}
                        {r.exerciseIds.map((exId) => (
                          <p key={exId}>
                            <strong>{exName(exId)}</strong>:{' '}
                            {r.sets.filter((s) => s.exercise_id === exId).map((s) => `${s.reps ?? '–'}${s.weightH !== null ? ` × ${formatKg(s.weightH)}` : ''}`).join(' · ')}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="task-actions">
                    <Button variant="secondary" disabled={busyId === r.workout.id} onClick={() => void guarded(r.workout.id, () => sport.toggleCompleted(r.workout.id, !r.completed), 'Durum güncellenemedi.')}>
                      {r.completed ? 'Tamamlamayı geri al' : 'Tamamlandı yap'}
                    </Button>
                    <Button variant="secondary" disabled={busyId === r.workout.id} onClick={() => setForm({ initial: r })}>Düzenle</Button>
                    <Button variant="secondary" disabled={busyId === r.workout.id} onClick={() => remove(r)}>Sil</Button>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length > visible && <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE)}>Daha fazla göster ({rows.length - visible})</Button>}
        </>
      )}
    </>
  );
}

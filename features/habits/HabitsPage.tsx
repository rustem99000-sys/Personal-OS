import { useMemo, useRef, useState } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { todayISO } from '../../lib/dates';
import { safeTimeZone, utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useProfile } from '../profile/useProfile';
import { HabitCard } from './HabitCard';
import { HabitForm } from './HabitForm';
import { isScheduled } from './habitLogic';
import type { Habit, HabitInput } from './types';
import { useHabits } from './useHabits';

const EMPTY: Set<string> = new Set();

export default function HabitsPage() {
  const { profile } = useProfile();
  const tz = safeTimeZone(profile?.timezone);
  const today = todayISO(tz);
  const toast = useToast();
  const { habits, logs, loading, error, reload, create, update, setArchived, remove, toggleLog } = useHabits();

  const [editing, setEditing] = useState<Habit | 'new' | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const doneMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const l of logs) {
      const set = map.get(l.habit_id);
      if (set) set.add(l.log_date);
      else map.set(l.habit_id, new Set([l.log_date]));
    }
    return map;
  }, [logs]);

  const active = habits.filter((h) => h.archived_at === null);
  const archived = habits.filter((h) => h.archived_at !== null);
  const todays = active.filter((h) => h.frequency !== 'weekly' && isScheduled(h, today));
  const todaysDone = todays.filter((h) => doneMap.get(h.id)?.has(today)).length;

  function openForm(target: Habit | 'new') {
    setEditing(target);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  async function handleSave(input: HabitInput) {
    if (editing === 'new') {
      await create(input);
      toast.push('success', 'Alışkanlık eklendi.');
    } else if (editing) {
      await update(editing.id, input);
      toast.push('success', 'Alışkanlık güncellendi.');
    }
    setEditing(null);
  }

  async function guarded(key: string, action: () => Promise<void>, failMessage: string) {
    setBusyKey(key);
    try {
      await action();
    } catch (err) {
      toast.push('error', `${failMessage} ${dataErrorMessage(err)}`);
    } finally {
      setBusyKey(null);
    }
  }

  function handleToggle(habit: Habit, date: string) {
    void guarded(`${habit.id}:${date}`, () => toggleLog(habit.id, date, today), 'İşaretleme kaydedilemedi.');
  }

  function handleArchive(habit: Habit) {
    const willArchive = habit.archived_at === null;
    void guarded(
      habit.id,
      async () => {
        await setArchived(habit.id, willArchive);
        toast.push('success', willArchive ? 'Alışkanlık arşivlendi. Geçmiş kayıtların korunuyor.' : 'Alışkanlık arşivden çıkarıldı.');
      },
      'İşlem tamamlanamadı.',
    );
  }

  function handleDelete(habit: Habit) {
    const logCount = doneMap.get(habit.id)?.size ?? 0;
    const msg = `"${habit.name}" ve ${logCount} geçmiş kaydı KALICI olarak silinecek. Geçmişi saklamak istiyorsan bunun yerine Arşivle seçeneğini kullan. Yine de silinsin mi?`;
    if (!window.confirm(msg)) return;
    void guarded(
      habit.id,
      async () => {
        await remove(habit.id);
        if (expandedId === habit.id) setExpandedId(null);
        toast.push('success', 'Alışkanlık silindi.');
      },
      'Alışkanlık silinemedi.',
    );
  }

  function renderCard(h: Habit) {
    return (
      <HabitCard
        key={h.id}
        habit={h}
        done={doneMap.get(h.id) ?? EMPTY}
        today={today}
        createdDate={utcToZoned(Date.parse(h.created_at), tz).date}
        busyKey={busyKey}
        expanded={expandedId === h.id}
        onExpand={() => setExpandedId((cur) => (cur === h.id ? null : h.id))}
        onToggle={(date) => handleToggle(h, date)}
        onEdit={() => openForm(h)}
        onArchive={() => handleArchive(h)}
        onDelete={() => handleDelete(h)}
      />
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Alışkanlıklar</h1>
        <Button onClick={() => openForm('new')}>Yeni alışkanlık</Button>
      </div>

      {editing && (
        <div ref={formRef}>
          <Card title={editing === 'new' ? 'Yeni alışkanlık' : 'Alışkanlığı düzenle'}>
            <HabitForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} onSubmit={handleSave} onCancel={() => setEditing(null)} />
          </Card>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card>
          <p className="form-error" role="alert">{error}</p>
          <Button variant="secondary" onClick={() => void reload()}>Tekrar dene</Button>
        </Card>
      ) : habits.length === 0 ? (
        <Card>
          <EmptyState title="Henüz alışkanlık yok" description="İlk alışkanlığını ekleyerek takibe başla." action={<Button onClick={() => openForm('new')}>Yeni alışkanlık</Button>} />
        </Card>
      ) : (
        <>
          {todays.length > 0 && (
            <Card title={`Bugün: ${todaysDone}/${todays.length} tamamlandı`}>
              <ul className="today-list">
                {todays.map((h) => {
                  const isDone = doneMap.get(h.id)?.has(today) ?? false;
                  return (
                    <li key={h.id} className="today-item">
                      <label className="task-check">
                        <input type="checkbox" checked={isDone} disabled={busyKey === `${h.id}:${today}`} onChange={() => handleToggle(h, today)} aria-label={`"${h.name}" bugün ${isDone ? 'yapıldı, işareti kaldır' : 'yapıldı olarak işaretle'}`} />
                      </label>
                      <span className={isDone ? 'subtask-done' : ''}><span className="subtask-title">{h.name}</span></span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {active.length === 0 ? (
            <Card><EmptyState title="Aktif alışkanlık yok" description="Tüm alışkanlıkların arşivde." /></Card>
          ) : (
            <ul className="habit-list">{active.map(renderCard)}</ul>
          )}

          {archived.length > 0 && (
            <>
              <h2 className="section-title">
                <button type="button" className="link-btn" aria-expanded={showArchived} onClick={() => setShowArchived((s) => !s)}>
                  Arşiv ({archived.length}) {showArchived ? '▾' : '▸'}
                </button>
              </h2>
              {showArchived && <ul className="habit-list">{archived.map(renderCard)}</ul>}
            </>
          )}

          <p className="muted cal-note">
            Seri: üst üste tamamlanan planlı gün (haftalık hedefte hafta). Bugün henüz yapılmadıysa seri bozulmaz. Yüzde,
            yeterli veri yoksa "—" gösterilir. Hatırlatıcılar bildirim sistemiyle (Aşama 4) eklenecek.
          </p>
        </>
      )}
    </>
  );
}

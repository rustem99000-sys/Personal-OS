import { useMemo } from 'react';
import { addDays } from '../../lib/dates';
import { Button } from '../../ui/Button';
import { formatDayTitle, formatShortDay } from '../calendar/calendarLogic';
import { HabitDetail } from './HabitDetail';
import {
  bestStreak, completionRate, currentStreak, effectiveStart, isScheduled, missedDays, shortWeekday, weeklyProgress,
} from './habitLogic';
import { FREQUENCY_LABELS, WEEKDAY_SHORT } from './types';
import type { Habit } from './types';

interface Props {
  habit: Habit;
  done: Set<string>;
  today: string;
  createdDate: string;
  busyKey: string | null;
  expanded: boolean;
  onExpand: () => void;
  onToggle: (date: string) => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}

function scheduleLabel(h: Habit): string {
  if (h.frequency === 'custom') return h.weekdays.map((d) => WEEKDAY_SHORT[d - 1]).join(', ');
  if (h.frequency === 'weekly') return `Haftada ${h.weekly_target ?? 1} kez`;
  return FREQUENCY_LABELS.daily;
}

export function HabitCard({ habit, done, today, createdDate, busyKey, expanded, onExpand, onToggle, onEdit, onArchive, onDelete }: Props) {
  const archived = habit.archived_at !== null;
  const stats = useMemo(() => {
    const start = effectiveStart(createdDate, done);
    return {
      start,
      current: currentStreak(habit, done, today, start),
      best: bestStreak(habit, done, today, start),
      completion: completionRate(habit, done, today, start),
      missed: missedDays(habit, done, today, start, 7),
      week: weeklyProgress(habit, done, today),
    };
  }, [habit, done, today, createdDate]);

  const unit = habit.frequency === 'weekly' ? 'hafta' : 'gün';
  const strip = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  return (
    <li className={archived ? 'habit habit-archived' : 'habit'}>
      <div className="habit-head">
        <button type="button" className="task-title" aria-expanded={expanded} onClick={onExpand}>{habit.name}</button>
        <div className="task-meta">
          <span className="badge">{scheduleLabel(habit)}</span>
          {habit.category && <span className="badge">{habit.category}</span>}
          {archived && <span className="badge">Arşivde</span>}
        </div>
      </div>

      <div className="habit-stats">
        <div><strong>{stats.current}</strong> <span className="muted">{unit} seri</span></div>
        <div><strong>{stats.best}</strong> <span className="muted">{unit} en iyi</span></div>
        <div>
          <strong>{stats.completion.rate === null ? '—' : `%${stats.completion.rate}`}</strong>{' '}
          <span className="muted">{habit.frequency === 'weekly' ? 'son 4 hafta' : 'son 30 gün'}</span>
        </div>
        {habit.frequency === 'weekly' && (
          <div><strong>{stats.week.count}/{stats.week.target}</strong> <span className="muted">bu hafta</span></div>
        )}
      </div>

      {!archived && (
        <div className="habit-strip" role="group" aria-label={`${habit.name} son 7 gün`}>
          {strip.map((d) => {
            const isDone = done.has(d);
            const off = habit.frequency !== 'weekly' && !isScheduled(habit, d);
            return (
              <button
                key={d}
                type="button"
                className={`strip-day${isDone ? ' is-done' : ''}${off ? ' is-off' : ''}${d === today ? ' is-today' : ''}`}
                aria-pressed={isDone}
                disabled={busyKey === `${habit.id}:${d}`}
                aria-label={`${formatDayTitle(d)}: ${isDone ? 'yapıldı, işareti kaldır' : 'yapıldı olarak işaretle'}`}
                onClick={() => onToggle(d)}
              >
                <span className="strip-wd">{shortWeekday(d)}</span>
                <span className="strip-num">{isDone ? '✓' : Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
      )}

      {stats.missed.length > 0 && !archived && (
        <p className="muted habit-missed">Son 7 günde eksik: {stats.missed.map(formatShortDay).join(', ')}</p>
      )}

      <div className="task-actions habit-actions">
        <Button variant="secondary" onClick={onEdit}>Düzenle</Button>
        <Button variant="secondary" onClick={onArchive}>{archived ? 'Arşivden çıkar' : 'Arşivle'}</Button>
        <Button variant="secondary" onClick={onDelete}>Kalıcı sil</Button>
      </div>

      {expanded && (
        <HabitDetail habit={habit} done={done} today={today} start={stats.start} busyKey={busyKey} onToggle={onToggle} />
      )}
    </li>
  );
}

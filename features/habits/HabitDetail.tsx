import { useMemo, useState } from 'react';
import { addMonths } from '../../lib/dates';
import { Button } from '../../ui/Button';
import { formatDayTitle, formatMonthTitle } from '../calendar/calendarLogic';
import { monthCells, weeklySeries } from './habitLogic';
import type { DayStatus } from './habitLogic';
import type { Habit } from './types';
import { WEEKDAY_SHORT } from './types';

const STATUS_LABEL: Record<DayStatus, string> = {
  done: 'yapıldı',
  missed: 'kaçırıldı',
  pending: 'bugün bekliyor',
  off: 'planlı değil',
  future: 'henüz gelmedi',
  before: 'alışkanlıktan önce',
};

interface Props {
  habit: Habit;
  done: Set<string>;
  today: string;
  start: string;
  busyKey: string | null;
  onToggle: (date: string) => void;
}

function WeeklyChart({ habit, done, today, start }: Pick<Props, 'habit' | 'done' | 'today' | 'start'>) {
  const series = useMemo(() => weeklySeries(habit, done, today, start, 8), [habit, done, today, start]);
  const hasData = series.some((p) => p.percent !== null);
  if (!hasData) return <p className="muted">Grafik için henüz yeterli veri yok.</p>;
  const w = 320;
  const h = 130;
  const barW = 28;
  const gap = (w - series.length * barW) / (series.length + 1);
  const summary = series.map((p) => `${p.weekStart}: ${p.percent === null ? 'veri yok' : `%${p.percent}`}`).join(', ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Son 8 haftanın tamamlanma yüzdesi. ${summary}`} className="habit-chart">
      <line x1="0" y1={h - 20} x2={w} y2={h - 20} stroke="var(--border)" />
      {series.map((p, i) => {
        const x = gap + i * (barW + gap);
        const barH = p.percent === null ? 0 : ((h - 40) * p.percent) / 100;
        return (
          <g key={p.weekStart}>
            <rect x={x} y={h - 20 - barH} width={barW} height={barH} rx="3" fill="var(--primary)">
              <title>{`${p.weekStart} haftası: ${p.percent === null ? 'veri yok' : `%${p.percent} (${p.done}/${p.scheduled})`}`}</title>
            </rect>
            {p.percent !== null && <text x={x + barW / 2} y={h - 24 - barH} textAnchor="middle" fontSize="10" fill="var(--muted)">{p.percent}</text>}
            <text x={x + barW / 2} y={h - 6} textAnchor="middle" fontSize="9" fill="var(--muted)">{p.weekStart.slice(8)}.{p.weekStart.slice(5, 7)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function HabitDetail({ habit, done, today, start, busyKey, onToggle }: Props) {
  const [month, setMonth] = useState(today);
  const cells = useMemo(() => monthCells(habit, done, month, today, start), [habit, done, month, today, start]);

  return (
    <div className="habit-detail">
      <div className="cal-toolbar">
        <div className="cal-nav">
          <Button variant="secondary" onClick={() => setMonth(addMonths(month, -1))} aria-label="Önceki ay">‹</Button>
          <Button variant="secondary" onClick={() => setMonth(addMonths(month, 1))} aria-label="Sonraki ay">›</Button>
        </div>
        <h3 className="cal-title" aria-live="polite">{formatMonthTitle(month)}</h3>
      </div>
      <div className="habit-month" role="group" aria-label={`${habit.name} ${formatMonthTitle(month)} takvimi`}>
        {WEEKDAY_SHORT.map((w) => <div key={w} className="month-head" aria-hidden="true">{w}</div>)}
        {cells.map((c) => (
          <button
            key={c.date}
            type="button"
            className={`habit-day st-${c.status}${c.inMonth ? '' : ' is-other'}`}
            disabled={c.status === 'future' || busyKey === `${habit.id}:${c.date}`}
            aria-pressed={c.status === 'done'}
            aria-label={`${formatDayTitle(c.date)}: ${STATUS_LABEL[c.status]}`}
            onClick={() => onToggle(c.date)}
          >
            {Number(c.date.slice(8))}
          </button>
        ))}
      </div>
      <p className="hint">Bir güne tıklayarak yapıldı/yapılmadı olarak değiştirebilirsin.</p>
      <h3 className="sub-heading">Son 8 hafta</h3>
      <WeeklyChart habit={habit} done={done} today={today} start={start} />
    </div>
  );
}

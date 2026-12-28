import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, addMonths, todayISO } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { safeTimeZone, utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Spinner } from '../../ui/Spinner';
import { useToast } from '../../ui/Toast';
import { useProfile } from '../profile/useProfile';
import { EventForm } from './EventForm';
import {
  conflictKeys, dayBounds, expandEvent, findEventConflicts, formatDayTitle, formatMonthTitle, formatShortDay,
  formatTime, goalItems, itemsOnDay, mondayOf, monthGrid, taskItems,
} from './calendarLogic';
import type { CalendarItem } from './calendarLogic';
import type { CalendarEvent, EventInput } from './types';
import { useCalendarData } from './useCalendarData';

type View = 'month' | 'week' | 'day';
const VIEW_LABELS: Record<View, string> = { month: 'Ay', week: 'Hafta', day: 'Gün' };
const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

type Editing = CalendarEvent | { date: string } | null;

function DayList({ items, date, tz, onOpen }: { items: CalendarItem[]; date: string; tz: string; onOpen: (id: string) => void }) {
  const dayItems = useMemo(() => itemsOnDay(items, date, tz), [items, date, tz]);
  const conflicts = useMemo(() => conflictKeys(dayItems), [dayItems]);
  if (dayItems.length === 0) return <p className="muted">Bu gün için kayıt yok.</p>;
  return (
    <ul className="agenda">
      {dayItems.map((it) => (
        <li key={`${it.key}:${date}`} className={`agenda-item agenda-${it.kind}${it.done ? ' agenda-done' : ''}`}>
          <span className="agenda-time">{it.allDay ? 'Tüm gün' : `${formatTime(it.start, tz)}–${formatTime(it.end, tz)}`}</span>
          {it.kind === 'event' ? (
            <button type="button" className="agenda-title" onClick={() => onOpen(it.id)}>{it.title}</button>
          ) : it.kind === 'goal' ? (
            <Link className="agenda-title" to="/hedefler">Hedef bitişi: {it.title}</Link>
          ) : (
            <Link className="agenda-title" to="/gorevler">Görev: {it.title}</Link>
          )}
          {it.recurring && <span className="badge">Tekrarlı</span>}
          {conflicts.has(it.key) && <span className="badge badge-overdue">Çakışma</span>}
          {it.category && <span className="badge">{it.category}</span>}
        </li>
      ))}
    </ul>
  );
}

export default function CalendarPage() {
  const { profile } = useProfile();
  const tz = safeTimeZone(profile?.timezone);
  const today = todayISO(tz);
  const toast = useToast();
  const { events, tasks, goals, loading, error, reload, create, update, remove } = useCalendarData();

  const [view, setView] = useState<View>('month');
  const [anchor, setAnchor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const date = anchor ?? today;

  const grid = useMemo(() => monthGrid(date), [date]);
  const monday = useMemo(() => mondayOf(date), [date]);

  const [rangeFrom, rangeTo] = useMemo<[number, number]>(() => {
    if (view === 'month') return [dayBounds(grid[0], tz)[0], dayBounds(grid[41], tz)[1]];
    if (view === 'week') return [dayBounds(monday, tz)[0], dayBounds(addDays(monday, 6), tz)[1]];
    return dayBounds(date, tz);
  }, [view, grid, monday, date, tz]);

  const items = useMemo(
    () => [...events.flatMap((ev) => expandEvent(ev, rangeFrom, rangeTo, tz)), ...taskItems(tasks, tz), ...goalItems(goals, tz)],
    [events, tasks, goals, rangeFrom, rangeTo, tz],
  );

  const title =
    view === 'month' ? formatMonthTitle(date)
    : view === 'week' ? `${formatShortDay(monday)} – ${formatShortDay(addDays(monday, 6))}`
    : formatDayTitle(date);

  function move(dir: 1 | -1) {
    if (view === 'month') setAnchor(addMonths(date, dir));
    else if (view === 'week') setAnchor(addDays(date, 7 * dir));
    else setAnchor(addDays(date, dir));
  }

  function openForm(target: Editing) {
    setEditing(target);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }

  function openEventById(id: string) {
    const ev = events.find((e) => e.id === id);
    if (ev) openForm(ev);
  }

  const editingEvent = editing && 'id' in editing ? editing : null;

  async function handleSave(input: EventInput): Promise<boolean> {
    const candidate: CalendarEvent = {
      id: editingEvent?.id ?? '__new__', user_id: '', task_id: null, reminder_minutes: editingEvent?.reminder_minutes ?? null,
      created_at: '', updated_at: '', ...input,
    };
    const conflicts = findEventConflicts(candidate, events, tz);
    if (conflicts.length > 0) {
      const lines = conflicts.slice(0, 3).map((c) => {
        const z = utcToZoned(c.candidate.start, tz);
        return `• ${c.other.title} (${formatShortDay(z.date)} ${formatTime(c.other.start, tz)})`;
      });
      const more = conflicts.length > 3 ? `\n…ve ${conflicts.length - 3} çakışma daha` : '';
      if (!window.confirm(`Bu etkinlik başka etkinliklerle çakışıyor:\n${lines.join('\n')}${more}\n\nYine de kaydedilsin mi?`)) return false;
    }
    if (editingEvent) {
      await update(editingEvent.id, input);
      toast.push('success', 'Etkinlik güncellendi.');
    } else {
      await create(input);
      toast.push('success', 'Etkinlik eklendi.');
    }
    setEditing(null);
    return true;
  }

  async function handleDelete() {
    if (!editingEvent) return;
    const extra = editingEvent.recurrence_rule ? ' Tüm tekrarları da silinecek.' : '';
    if (!window.confirm(`"${editingEvent.title}" etkinliği kalıcı olarak silinecek.${extra} Devam edilsin mi?`)) return;
    try {
      await remove(editingEvent.id);
      toast.push('success', 'Etkinlik silindi.');
      setEditing(null);
    } catch (err) {
      toast.push('error', `Etkinlik silinemedi. ${dataErrorMessage(err)}`);
    }
  }

  const viewMonth = date.slice(0, 7);

  return (
    <>
      <div className="page-head">
        <h1>Takvim</h1>
        <Button onClick={() => openForm({ date })}>Yeni etkinlik</Button>
      </div>

      {editing && (
        <div ref={formRef}>
          <Card title={editingEvent ? 'Etkinliği düzenle' : 'Yeni etkinlik'}>
            <EventForm
              key={editingEvent ? editingEvent.id : 'new'}
              tz={tz}
              initial={editingEvent ?? undefined}
              defaultDate={'date' in editing ? editing.date : date}
              onSubmit={handleSave}
              onCancel={() => setEditing(null)}
              onDelete={editingEvent ? () => void handleDelete() : undefined}
            />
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
      ) : (
        <>
          <div className="cal-toolbar">
            <div className="cal-nav">
              <Button variant="secondary" onClick={() => move(-1)} aria-label="Önceki">‹</Button>
              <Button variant="secondary" onClick={() => setAnchor(null)}>Bugün</Button>
              <Button variant="secondary" onClick={() => move(1)} aria-label="Sonraki">›</Button>
            </div>
            <h2 className="cal-title" aria-live="polite">{title}</h2>
            <div className="tabs" role="group" aria-label="Takvim görünümü">
              {(['month', 'week', 'day'] as View[]).map((v) => (
                <button key={v} type="button" className="tab" aria-pressed={view === v} onClick={() => setView(v)}>{VIEW_LABELS[v]}</button>
              ))}
            </div>
          </div>

          {view === 'month' && (
            <>
              <div className="month-grid" role="group" aria-label={title}>
                {WEEKDAYS.map((w) => <div key={w} className="month-head" aria-hidden="true">{w}</div>)}
                {grid.map((d) => {
                  const dayItems = itemsOnDay(items, d, tz);
                  const cls = ['month-cell', d === today ? 'is-today' : '', d === date ? 'is-selected' : '', d.slice(0, 7) !== viewMonth ? 'is-other' : ''].join(' ').trim();
                  return (
                    <button key={d} type="button" className={cls} onClick={() => setAnchor(d)} aria-label={`${formatDayTitle(d)}, ${dayItems.length} kayıt`} aria-pressed={d === date}>
                      <span className="month-num">{Number(d.slice(8))}</span>
                      <span className="month-chips">
                        {dayItems.slice(0, 2).map((it) => <span key={it.key} className={`chip chip-${it.kind}`}>{it.title}</span>)}
                        {dayItems.length > 2 && <span className="chip-more">+{dayItems.length - 2}</span>}
                      </span>
                      {dayItems.length > 0 && <span className="month-dots" aria-hidden="true">{'•'.repeat(Math.min(dayItems.length, 3))}</span>}
                    </button>
                  );
                })}
              </div>
              <Card title={formatDayTitle(date)} className="cal-day-card">
                <DayList items={items} date={date} tz={tz} onOpen={openEventById} />
                <Button variant="secondary" onClick={() => openForm({ date })}>Bu güne etkinlik ekle</Button>
              </Card>
            </>
          )}

          {view === 'week' && (
            <div className="week-grid">
              {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => (
                <section key={d} className={d === today ? 'week-day is-today' : 'week-day'}>
                  <h3><button type="button" className="link-btn" onClick={() => { setAnchor(d); setView('day'); }}>{formatShortDay(d)}</button></h3>
                  <DayList items={items} date={d} tz={tz} onOpen={openEventById} />
                </section>
              ))}
            </div>
          )}

          {view === 'day' && (
            <Card>
              <DayList items={items} date={date} tz={tz} onOpen={openEventById} />
              <Button variant="secondary" onClick={() => openForm({ date })}>Bu güne etkinlik ekle</Button>
            </Card>
          )}

          <p className="muted cal-note">Vadesi olan görevler ve bitiş tarihi olan hedefler takvimde tüm gün öğesi olarak görünür. Hatırlatıcılar bildirim sistemi geliştirildiğinde (Aşama 4) eklenecek.</p>
        </>
      )}
    </>
  );
}

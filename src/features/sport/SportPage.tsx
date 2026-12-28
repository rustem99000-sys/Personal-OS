import { useMemo, useState } from 'react';
import { todayISO } from '../../lib/dates';
import { safeTimeZone } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Spinner } from '../../ui/Spinner';
import { useProfile } from '../profile/useProfile';
import { ExercisesTab } from './ExercisesTab';
import { ProgramsTab } from './ProgramsTab';
import { ProgressTab } from './ProgressTab';
import { WorkoutsTab } from './WorkoutsTab';
import { buildWorkoutRows, weeklyStats } from './sportLogic';
import { useSport } from './useSport';

type Tab = 'workouts' | 'programs' | 'exercises' | 'progress';
const TABS: { id: Tab; label: string }[] = [
  { id: 'workouts', label: 'Antrenmanlar' },
  { id: 'programs', label: 'Programlar' },
  { id: 'exercises', label: 'Egzersizler' },
  { id: 'progress', label: 'İlerleme' },
];

export default function SportPage() {
  const { profile } = useProfile();
  const today = todayISO(safeTimeZone(profile?.timezone));
  const sport = useSport();
  const [tab, setTab] = useState<Tab>('workouts');

  const rows = useMemo(() => buildWorkoutRows(sport.workouts, sport.sets), [sport.workouts, sport.sets]);
  const week = useMemo(() => weeklyStats(rows, today, 1)[0], [rows, today]);
  const totalCompleted = useMemo(() => rows.filter((r) => r.completed).length, [rows]);

  return (
    <>
      <div className="page-head">
        <h1>Spor</h1>
      </div>

      {sport.loading ? (
        <Spinner />
      ) : sport.error ? (
        <Card>
          <p className="form-error" role="alert">{sport.error}</p>
          <Button variant="secondary" onClick={() => void sport.reload()}>Tekrar dene</Button>
        </Card>
      ) : (
        <>
          <div className="grid stat-grid">
            <div className="card stat"><span className="muted">Bu hafta antrenman</span><strong>{week.count}</strong></div>
            <div className="card stat"><span className="muted">Bu hafta süre</span><strong>{week.minutes} dk</strong></div>
            <div className="card stat"><span className="muted">Toplam tamamlanan</span><strong>{totalCompleted}</strong></div>
          </div>

          <div className="tabs" role="group" aria-label="Spor bölümleri">
            {TABS.map((t) => (
              <button key={t.id} type="button" className="tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>

          {tab === 'workouts' && <WorkoutsTab sport={sport} rows={rows} today={today} />}
          {tab === 'programs' && <ProgramsTab sport={sport} />}
          {tab === 'exercises' && <ExercisesTab sport={sport} />}
          {tab === 'progress' && <ProgressTab sport={sport} rows={rows} today={today} />}
        </>
      )}
    </>
  );
}

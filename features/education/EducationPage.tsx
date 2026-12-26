import { useMemo, useState } from 'react';
import { todayISO } from '../../lib/dates';
import { safeTimeZone } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Spinner } from '../../ui/Spinner';
import { useProfile } from '../profile/useProfile';
import { formatDuration, todayAndWeek, topicProgress } from './educationLogic';
import { ExamsTab } from './ExamsTab';
import { StudyTab } from './StudyTab';
import { SubjectsTab } from './SubjectsTab';
import { SummaryTab } from './SummaryTab';
import { useEducation } from './useEducation';

type Tab = 'summary' | 'subjects' | 'study' | 'exams';
const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Özet' },
  { id: 'subjects', label: 'Dersler ve konular' },
  { id: 'study', label: 'Çalışma' },
  { id: 'exams', label: 'Denemeler' },
];

export default function EducationPage() {
  const { profile } = useProfile();
  const tz = safeTimeZone(profile?.timezone);
  const today = todayISO(tz);
  const edu = useEducation();
  const [tab, setTab] = useState<Tab>('summary');

  const totals = useMemo(() => todayAndWeek(edu.sessions, today, tz), [edu.sessions, today, tz]);
  const progress = useMemo(() => topicProgress(edu.topics), [edu.topics]);
  const questions = useMemo(() => edu.sessions.reduce((sum, s) => sum + s.question_count, 0), [edu.sessions]);

  return (
    <>
      <div className="page-head">
        <h1>Eğitim (TYT/AYT)</h1>
      </div>

      {edu.loading ? (
        <Spinner />
      ) : edu.error ? (
        <Card>
          <p className="form-error" role="alert">{edu.error}</p>
          <Button variant="secondary" onClick={() => void edu.reload()}>Tekrar dene</Button>
        </Card>
      ) : (
        <>
          <div className="grid stat-grid">
            <div className="card stat"><span className="muted">Bugün</span><strong>{formatDuration(totals.today)}</strong></div>
            <div className="card stat"><span className="muted">Bu hafta</span><strong>{formatDuration(totals.week)}</strong></div>
            <div className="card stat"><span className="muted">Çözülen soru</span><strong>{questions}</strong></div>
            <div className="card stat"><span className="muted">Konu tamamlama</span><strong>{progress.percent === null ? '—' : `%${progress.percent}`}</strong></div>
          </div>

          <div className="tabs" role="group" aria-label="Eğitim bölümleri">
            {TABS.map((t) => (
              <button key={t.id} type="button" className="tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>

          {tab === 'summary' && <SummaryTab edu={edu} tz={tz} today={today} />}
          {tab === 'subjects' && <SubjectsTab edu={edu} tz={tz} />}
          {tab === 'study' && <StudyTab edu={edu} tz={tz} />}
          {tab === 'exams' && <ExamsTab edu={edu} tz={tz} />}
        </>
      )}
    </>
  );
}

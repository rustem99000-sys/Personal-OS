import { useEffect, useMemo, useState } from 'react';
import { formatDate } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { utcToZoned } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { SelectField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { formatDuration, subjectStats } from './educationLogic';
import type { SessionFormValues } from './educationValidation';
import { SessionForm } from './SessionForm';
import { elapsedMs, formatClock, loadTimer, pauseTimer, resumeTimer, saveTimer, startTimer } from './studyTimer';
import type { TimerState } from './studyTimer';
import type { SessionInput, StudySession } from './types';
import type { EducationApi } from './useEducation';

type FormState = { mode: 'new'; prefill?: Partial<SessionFormValues>; fromTimer: boolean } | { mode: 'edit'; session: StudySession } | null;

const PAGE = 30;

export function StudyTab({ edu, tz }: { edu: EducationApi; tz: string }) {
  const toast = useToast();
  const { subjects, topics, sessions } = edu;
  const [timer, setTimerState] = useState<TimerState | null>(() => loadTimer());
  const [now, setNow] = useState(() => Date.now());
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [form, setForm] = useState<FormState>(null);
  const [visible, setVisible] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);

  const running = timer !== null && timer.segmentStart !== null;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  function setTimer(next: TimerState | null) {
    setTimerState(next);
    saveTimer(next);
    setNow(Date.now());
  }

  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Silinmiş ders';
  const topicName = (id: string | null) => (id ? topics.find((t) => t.id === id)?.name ?? null : null);
  const timerSubject = timer ? subjects.find((s) => s.id === timer.subjectId) : undefined;
  const stats = useMemo(() => subjectStats(subjects, sessions), [subjects, sessions]);
  const selectableTopics = topics.filter((t) => t.subject_id === subjectId);

  function start() {
    if (!subjectId) {
      toast.push('error', 'Önce bir ders seç.');
      return;
    }
    setTimer(startTimer(subjectId, topicId || null, Date.now()));
  }

  function finish() {
    if (!timer) return;
    const t = Date.now();
    const paused = pauseTimer(timer, t);
    setTimer(paused);
    const z = utcToZoned(timer.startedAt, tz);
    setForm({
      mode: 'new',
      fromTimer: true,
      prefill: {
        subjectId: timer.subjectId,
        topicId: timer.topicId ?? '',
        date: z.date,
        time: z.time,
        minutes: String(Math.max(1, Math.round(elapsedMs(paused, t) / 60000))),
      },
    });
  }

  function discard() {
    if (!window.confirm('Çalışan kronometre ve geçen süre silinecek. Devam edilsin mi?')) return;
    setTimer(null);
    setForm(null);
  }

  async function save(input: SessionInput) {
    if (!form) return;
    if (form.mode === 'edit') {
      await edu.editSession(form.session.id, input);
      toast.push('success', 'Çalışma kaydı güncellendi.');
    } else {
      await edu.addSession(input);
      toast.push('success', 'Çalışma kaydedildi.');
      if (form.fromTimer) setTimer(null);
    }
    setForm(null);
  }

  async function remove(s: StudySession) {
    if (!window.confirm('Bu çalışma kaydı silinecek. Devam edilsin mi?')) return;
    setBusyId(s.id);
    try {
      await edu.removeSession(s.id);
      toast.push('success', 'Çalışma kaydı silindi.');
    } catch (err) {
      toast.push('error', `Kayıt silinemedi. ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  if (subjects.length === 0) {
    return (
      <Card>
        <EmptyState title="Önce ders ekle" description="Çalışma kaydı tutabilmek için en az bir ders olmalı. 'Dersler ve konular' sekmesinden ekleyebilirsin." />
      </Card>
    );
  }

  return (
    <>
      <Card title="Kronometre">
        {timer && !timerSubject ? (
          <>
            <p className="form-error" role="alert">Kronometredeki ders silinmiş. Süreyi atabilirsin.</p>
            <Button variant="secondary" onClick={() => setTimer(null)}>Kronometreyi sıfırla</Button>
          </>
        ) : timer ? (
          <>
            <p className="timer-clock" role="timer" aria-live="off">{formatClock(elapsedMs(timer, now))}</p>
            <p className="muted">{timerSubject?.name}{topicName(timer.topicId) ? ` · ${topicName(timer.topicId)}` : ''}{running ? '' : ' · duraklatıldı'}</p>
            <div className="form-actions">
              {running ? (
                <Button variant="secondary" onClick={() => setTimer(pauseTimer(timer, Date.now()))}>Duraklat</Button>
              ) : (
                <Button variant="secondary" onClick={() => setTimer(resumeTimer(timer, Date.now()))}>Devam et</Button>
              )}
              <Button onClick={finish}>Bitir ve kaydet</Button>
              <Button variant="ghost" onClick={discard}>Vazgeç</Button>
            </div>
          </>
        ) : (
          <>
            <div className="form-row">
              <SelectField label="Ders" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTopicId(''); }}>
                <option value="">Ders seç</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </SelectField>
              <SelectField label="Konu (isteğe bağlı)" value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={!subjectId}>
                <option value="">Konu seçilmedi</option>
                {selectableTopics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </SelectField>
            </div>
            <div className="form-actions">
              <Button onClick={start}>Başlat</Button>
              <Button variant="secondary" onClick={() => setForm({ mode: 'new', fromTimer: false, prefill: { subjectId, topicId } })}>Manuel kayıt ekle</Button>
            </div>
            <p className="hint">Kronometre sayfayı yenilesen ya da kapatsan da bu tarayıcıda devam eder.</p>
          </>
        )}
      </Card>

      {form && (
        <Card title={form.mode === 'edit' ? 'Çalışma kaydını düzenle' : 'Çalışma kaydı'}>
          <SessionForm
            key={form.mode === 'edit' ? form.session.id : 'new'}
            tz={tz}
            subjects={subjects}
            topics={topics}
            initial={form.mode === 'edit' ? form.session : undefined}
            prefill={form.mode === 'new' ? form.prefill : undefined}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        </Card>
      )}

      <Card title="Derslere göre">
        {sessions.length === 0 ? (
          <p className="muted">Henüz çalışma kaydı yok.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th scope="col">Ders</th><th scope="col">Süre</th><th scope="col">Soru</th><th scope="col">Doğru</th><th scope="col">Yanlış</th><th scope="col">Doğruluk</th></tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.subjectId}>
                    <th scope="row">{s.name}</th>
                    <td>{formatDuration(s.seconds)}</td>
                    <td>{s.questions}</td>
                    <td>{s.correct}</td>
                    <td>{s.wrong}</td>
                    <td>{s.accuracy === null ? '—' : `%${s.accuracy}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Çalışma geçmişi">
        {sessions.length === 0 ? (
          <p className="muted">Henüz çalışma kaydı yok.</p>
        ) : (
          <>
            <ul className="session-list">
              {sessions.slice(0, visible).map((s) => {
                const z = utcToZoned(Date.parse(s.started_at), tz);
                const tn = topicName(s.topic_id);
                return (
                  <li key={s.id} className="session">
                    <div className="session-main">
                      <strong>{subjectName(s.subject_id)}</strong>{tn ? <span className="muted"> · {tn}</span> : null}
                      <div className="task-meta">
                        <span className="badge">{formatDate(z.date)} {z.time}</span>
                        <span className="badge">{formatDuration(s.duration_seconds)}</span>
                        {s.question_count > 0 && <span className="badge">{s.correct_count} D / {s.wrong_count} Y / {s.question_count} soru</span>}
                      </div>
                      {s.notes && <p className="task-desc muted">{s.notes}</p>}
                    </div>
                    <div className="task-actions">
                      <Button variant="secondary" onClick={() => setForm({ mode: 'edit', session: s })} disabled={busyId === s.id}>Düzenle</Button>
                      <Button variant="secondary" onClick={() => void remove(s)} disabled={busyId === s.id}>Sil</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {sessions.length > visible && <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE)}>Daha fazla göster ({sessions.length - visible})</Button>}
          </>
        )}
      </Card>
    </>
  );
}

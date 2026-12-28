import { useMemo, useState } from 'react';
import { formatDate, todayISO } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/Toast';
import { LineChart } from './EduCharts';
import { ExamForm } from './ExamForm';
import { buildExamRows, formatDelta, formatNet, previousRow, subjectAnalysis, trend } from './examLogic';
import type { ExamRow } from './examLogic';
import type { ExamInput, ExamType } from './types';
import type { EducationApi } from './useEducation';

export function ExamsTab({ edu, tz }: { edu: EducationApi; tz: string }) {
  const toast = useToast();
  const { subjects, exams, examItems } = edu;
  const [form, setForm] = useState<ExamRow | 'new' | null>(null);
  const [type, setType] = useState<ExamType>('TYT');
  const [busyId, setBusyId] = useState<string | null>(null);

  const rows = useMemo(() => buildExamRows(exams, examItems), [exams, examItems]);
  const listRows = useMemo(() => [...rows].reverse(), [rows]);
  const points = useMemo(() => trend(rows, type).map((p) => ({ id: p.id, label: p.label, date: p.date, value: p.net })), [rows, type]);
  const analysis = useMemo(() => subjectAnalysis(rows, type, subjects), [rows, type, subjects]);
  const best = useMemo(() => {
    const same = rows.filter((r) => r.exam.exam_type === type);
    return same.length ? Math.max(...same.map((r) => r.net)) : null;
  }, [rows, type]);
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'Silinmiş ders';

  async function save(input: ExamInput) {
    await edu.saveExam(input);
    toast.push('success', input.id ? 'Deneme güncellendi.' : 'Deneme eklendi.');
    setForm(null);
  }

  async function remove(r: ExamRow) {
    if (!window.confirm(`"${r.exam.name ?? r.exam.exam_type}" denemesi ve ders netleri kalıcı olarak silinecek. Devam edilsin mi?`)) return;
    setBusyId(r.exam.id);
    try {
      await edu.removeExam(r.exam.id);
      toast.push('success', 'Deneme silindi.');
    } catch (err) {
      toast.push('error', `Deneme silinemedi. ${dataErrorMessage(err)}`);
    } finally {
      setBusyId(null);
    }
  }

  if (subjects.length === 0) {
    return (
      <Card>
        <EmptyState title="Önce ders ekle" description="Deneme sonucu girebilmek için en az bir ders olmalı. 'Dersler ve konular' sekmesinden ekleyebilirsin." />
      </Card>
    );
  }

  return (
    <>
      <div className="page-head">
        <h2>Denemeler</h2>
        <Button onClick={() => setForm('new')}>Yeni deneme</Button>
      </div>

      {form && (
        <Card title={form === 'new' ? 'Yeni deneme' : 'Denemeyi düzenle'}>
          <ExamForm
            key={form === 'new' ? 'new' : form.exam.id}
            subjects={subjects}
            initial={form === 'new' ? undefined : form}
            defaultDate={todayISO(tz)}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        </Card>
      )}

      {rows.length === 0 ? (
        <Card>
          <EmptyState title="Henüz deneme yok" description="İlk deneme sonucunu ekleyerek net takibine başla." action={<Button onClick={() => setForm('new')}>Yeni deneme</Button>} />
        </Card>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Sınav türü">
            {(['TYT', 'AYT'] as ExamType[]).map((t) => (
              <button key={t} type="button" className="tab" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>
            ))}
          </div>

          <Card title={`${type} toplam net gelişimi`}>
            <LineChart points={points} ariaLabel={`${type} denemelerinin toplam neti`} />
            {best !== null && <p className="muted">En iyi toplam net: <strong>{formatNet(best)}</strong> · {points.length} deneme</p>}
          </Card>

          <Card title={`${type} ders bazlı gelişim`}>
            {analysis.length === 0 ? (
              <p className="muted">Bu sınav türü için henüz ders sonucu yok.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th scope="col">Ders</th><th scope="col">Deneme</th><th scope="col">Ortalama</th><th scope="col">En iyi</th><th scope="col">Son</th><th scope="col">Değişim</th></tr>
                  </thead>
                  <tbody>
                    {analysis.map((a) => (
                      <tr key={a.subjectId}>
                        <th scope="row">{a.name}</th>
                        <td>{a.count}</td>
                        <td>{formatNet(a.average)}</td>
                        <td>{formatNet(a.best)}</td>
                        <td>{formatNet(a.latest)}</td>
                        <td>{a.delta === null ? '—' : formatDelta(a.delta)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="hint">Değişim, aynı dersin bir önceki denemeye göre net farkıdır.</p>
          </Card>

          <h3 className="section-title">Deneme geçmişi</h3>
          <ul className="session-list">
            {listRows.map((r) => {
              const prev = previousRow(rows, r);
              return (
                <li key={r.exam.id} className="session">
                  <div className="session-main">
                    <strong>{r.exam.name ?? r.exam.exam_type}</strong>
                    <div className="task-meta">
                      <span className="badge">{r.exam.exam_type}</span>
                      <span className="badge">{formatDate(r.exam.taken_on)}</span>
                      <span className="badge">Net: {formatNet(r.net)}</span>
                      <span className="badge">{r.correct} D / {r.wrong} Y / {r.blank} B</span>
                      {prev && <span className="badge">Önceki denemeye göre {formatDelta(r.net - prev.net)}</span>}
                    </div>
                    <p className="muted exam-items">
                      {r.items.map((it) => `${subjectName(it.subject_id)}: ${formatNet(it.correct - it.wrong / 4)}`).join(' · ')}
                    </p>
                    {r.exam.notes && <p className="task-desc muted">{r.exam.notes}</p>}
                  </div>
                  <div className="task-actions">
                    <Button variant="secondary" onClick={() => setForm(r)} disabled={busyId === r.exam.id}>Düzenle</Button>
                    <Button variant="secondary" onClick={() => void remove(r)} disabled={busyId === r.exam.id}>Sil</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

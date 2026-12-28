import { useMemo, useState } from 'react';
import { formatDate } from '../../lib/dates';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { SelectField } from '../../ui/Field';
import { BarChart, LineChart } from '../education/EduCharts';
import { exerciseHistory, formatKg, personalBests, weeklyStats } from './sportLogic';
import type { WorkoutRow } from './sportLogic';
import type { SportApi } from './useSport';

export function ProgressTab({ sport, rows, today }: { sport: SportApi; rows: WorkoutRow[]; today: string }) {
  const { exercises } = sport;
  const withHistory = useMemo(() => exercises.filter((e) => exerciseHistory(e.id, rows).length > 0), [exercises, rows]);
  const [chosen, setChosen] = useState('');
  const exerciseId = chosen || withHistory[0]?.id || '';
  const history = useMemo(() => (exerciseId ? exerciseHistory(exerciseId, rows) : []), [exerciseId, rows]);
  const best = useMemo(() => personalBests(history), [history]);
  const weekly = useMemo(() => weeklyStats(rows, today, 8), [rows, today]);
  const hasWeights = history.some((p) => p.maxWeightH !== null);
  const points = history.map((p) => ({
    id: p.workoutId,
    label: '',
    date: p.date,
    value: hasWeights ? (p.maxWeightH ?? 0) / 100 : p.maxReps,
  }));

  return (
    <>
      <Card title="Haftalık antrenman sayısı (son 8 hafta)">
        <BarChart
          ariaLabel="Son 8 haftada tamamlanan antrenman sayısı"
          bars={weekly.map((w) => ({ key: w.weekStart, label: `${w.weekStart.slice(8)}.${w.weekStart.slice(5, 7)}`, value: w.count, caption: String(w.count) }))}
        />
        <p className="hint">Yalnızca "Tamamlandı" olarak işaretlenen antrenmanlar sayılır. Etiketler haftanın başlangıç gününü (pazartesi) gösterir.</p>
      </Card>

      {withHistory.length === 0 ? (
        <Card><EmptyState title="Egzersiz ilerlemesi için veri yok" description="Tamamlanan antrenmanlarında set kaydettikçe egzersiz bazlı ilerleme burada görünür." /></Card>
      ) : (
        <>
          <Card title="Egzersiz ilerlemesi">
            <SelectField label="Egzersiz" value={exerciseId} onChange={(e) => setChosen(e.target.value)}>
              {withHistory.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </SelectField>
            {best && (
              <ul className="review-list">
                {best.maxWeightH !== null && <li>En yüksek ağırlık: <strong>{formatKg(best.maxWeightH)}</strong> <span className="muted">({best.maxWeightDate ? formatDate(best.maxWeightDate) : ''})</span></li>}
                <li>En yüksek tekrar: <strong>{best.maxReps}</strong> <span className="muted">({best.maxRepsDate ? formatDate(best.maxRepsDate) : ''})</span></li>
                {best.maxVolumeH > 0 && <li>En yüksek hacim (bir antrenmanda): <strong>{formatKg(best.maxVolumeH)}</strong> <span className="muted">({best.maxVolumeDate ? formatDate(best.maxVolumeDate) : ''})</span></li>}
              </ul>
            )}
            <h3 className="sub-heading">{hasWeights ? 'Antrenman başına en yüksek ağırlık (kg)' : 'Antrenman başına en yüksek tekrar'}</h3>
            <LineChart points={points} unit={hasWeights ? 'kg' : 'tekrar'} ariaLabel={hasWeights ? 'Egzersizin antrenman başına en yüksek ağırlığı' : 'Egzersizin antrenman başına en yüksek tekrarı'} />
          </Card>

          <Card title="Son antrenmanlar">
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th scope="col">Tarih</th><th scope="col">Set</th><th scope="col">En yüksek ağırlık</th><th scope="col">En yüksek tekrar</th><th scope="col">Hacim</th></tr></thead>
                <tbody>
                  {[...history].reverse().slice(0, 10).map((p) => (
                    <tr key={p.workoutId}>
                      <th scope="row">{formatDate(p.date)}</th>
                      <td>{p.sets}</td>
                      <td>{p.maxWeightH === null ? '—' : formatKg(p.maxWeightH)}</td>
                      <td>{p.maxReps}</td>
                      <td>{p.volumeH > 0 ? formatKg(p.volumeH) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}

import { useMemo, useState } from 'react';
import { formatDate } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { SelectField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { BarChart, LineChart } from '../education/EduCharts';
import { ChessGoalForm, GameForm, OpeningForm } from './ChessForms';
import {
  currentRatings, dailyGameCounts, goalStatus, openingStats, periodRecords, ratingDeltas, ratingSeries, recordOf,
} from './chessLogic';
import type { Record3 } from './chessLogic';
import { COLOR_LABELS, RESULT_LABELS, TC_LABELS, TIME_CONTROLS } from './types';
import type { ChessGame, ChessGoal, GameInput, GameResult, Opening, TimeControl, ChessGoalInput, OpeningInput } from './types';
import type { ChessApi } from './useChess';

const fmtRecord = (r: Record3) => (r.total === 0 ? 'Maç yok' : `${r.wins}G ${r.draws}B ${r.losses}M${r.winRate !== null ? ` · %${r.winRate}` : ''}`);

function useGuard() {
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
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
  return { toast, busyId, guarded };
}

/* ---------------- Özet ---------------- */
export function ChessSummaryTab({ chess, today }: { chess: ChessApi; today: string }) {
  const { games } = chess;
  const [tc, setTc] = useState<TimeControl>('rapid');
  const ratings = useMemo(() => currentRatings(games), [games]);
  const series = useMemo(() => ratingSeries(games, tc).map((p) => ({ id: p.id, label: '', date: p.date, value: p.rating })), [games, tc]);
  const periods = useMemo(() => periodRecords(games, today), [games, today]);
  const counts = useMemo(() => dailyGameCounts(games, today, 7), [games, today]);
  const total = useMemo(() => recordOf(games), [games]);
  const white = useMemo(() => recordOf(games.filter((g) => g.color === 'white')), [games]);
  const black = useMemo(() => recordOf(games.filter((g) => g.color === 'black')), [games]);
  const openings = useMemo(() => openingStats(games).slice(0, 5), [games]);

  if (games.length === 0) {
    return <Card><EmptyState title="Henüz maç kaydı yok" description="Maçlarını 'Maçlar' sekmesinden elle ekleyerek rating ve istatistik takibine başla. Chess.com veya Lichess ile otomatik bağlantı yoktur." /></Card>;
  }

  return (
    <>
      <div className="grid stat-grid">
        {TIME_CONTROLS.map((t) => (
          <div key={t} className="card stat">
            <span className="muted">{TC_LABELS[t]}</span>
            <strong>{ratings[t] ? ratings[t]!.rating : '—'}</strong>
            <span className="muted">{ratings[t] ? `Son: ${formatDate(ratings[t]!.date)}` : 'Rating girilmedi'}</span>
          </div>
        ))}
      </div>
      <div className="grid stat-grid">
        <div className="card stat"><span className="muted">Bugün</span><strong>{periods.today.total} maç</strong><span className="muted">{fmtRecord(periods.today)}</span></div>
        <div className="card stat"><span className="muted">Bu hafta</span><strong>{periods.week.total} maç</strong><span className="muted">{fmtRecord(periods.week)}</span></div>
        <div className="card stat"><span className="muted">Toplam</span><strong>{total.total} maç</strong><span className="muted">{fmtRecord(total)}</span></div>
      </div>

      <Card title="Rating gelişimi">
        <div className="tabs" role="group" aria-label="Oyun türü">
          {TIME_CONTROLS.map((t) => <button key={t} type="button" className="tab" aria-pressed={tc === t} onClick={() => setTc(t)}>{TC_LABELS[t]}</button>)}
        </div>
        <LineChart points={series} unit="rating" ariaLabel={`${TC_LABELS[tc]} rating gelişimi`} />
        {series.length === 0 && <p className="hint">Bu oyun türünde rating girilmiş maç yok. Maç eklerken "Maç sonrası rating" alanını doldur.</p>}
      </Card>

      <Card title="Son 7 gün oynanan maç">
        <BarChart ariaLabel="Son 7 günde günlük maç sayısı" bars={counts.map((d) => ({ key: d.date, label: d.date.slice(8), value: d.count, caption: String(d.count) }))} />
      </Card>

      <Card title="Renge göre">
        <p>Beyaz: <strong>{fmtRecord(white)}</strong></p>
        <p>Siyah: <strong>{fmtRecord(black)}</strong></p>
        <p className="hint">Renk bilgisi girilmeyen maçlar bu hesaba katılmaz.</p>
      </Card>

      {openings.length > 0 && (
        <Card title="En çok oynanan açılışlar">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Açılış</th><th scope="col">Maç</th><th scope="col">G</th><th scope="col">B</th><th scope="col">M</th><th scope="col">Galibiyet</th></tr></thead>
              <tbody>
                {openings.map((o) => (
                  <tr key={o.name}><th scope="row">{o.name}</th><td>{o.total}</td><td>{o.wins}</td><td>{o.draws}</td><td>{o.losses}</td><td>{o.winRate === null ? '—' : `%${o.winRate}`}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

/* ---------------- Maçlar ---------------- */
export function GamesTab({ chess, today }: { chess: ChessApi; today: string }) {
  const { toast, busyId, guarded } = useGuard();
  const { games, openings } = chess;
  const [form, setForm] = useState<ChessGame | 'new' | null>(null);
  const [tcFilter, setTcFilter] = useState<'' | TimeControl>('');
  const [resultFilter, setResultFilter] = useState<'' | GameResult>('');
  const [visible, setVisible] = useState(30);
  const [expanded, setExpanded] = useState<string | null>(null);

  const deltas = useMemo(() => ratingDeltas(games), [games]);
  const list = useMemo(() => games.filter((g) => (!tcFilter || g.time_control === tcFilter) && (!resultFilter || g.result === resultFilter)), [games, tcFilter, resultFilter]);
  const names = useMemo(() => Array.from(new Set([...openings.map((o) => o.name), ...games.map((g) => g.opening).filter((n): n is string => !!n)])).sort((a, b) => a.localeCompare(b, 'tr')), [openings, games]);

  async function save(input: GameInput) {
    if (form === 'new') {
      await chess.addGame(input);
      toast.push('success', 'Maç eklendi.');
    } else if (form) {
      await chess.editGame(form.id, input);
      toast.push('success', 'Maç güncellendi.');
    }
    setForm(null);
  }

  function remove(g: ChessGame) {
    if (!window.confirm('Bu maç kaydı kalıcı olarak silinecek. Devam edilsin mi?')) return;
    void guarded(g.id, async () => {
      await chess.removeGame(g.id);
      toast.push('success', 'Maç silindi.');
    }, 'Maç silinemedi.');
  }

  return (
    <>
      <div className="page-head">
        <h2>Maçlar</h2>
        <Button onClick={() => setForm('new')}>Yeni maç</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni maç' : 'Maçı düzenle'}>
          <GameForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} defaultDate={today} defaultTc={tcFilter || 'rapid'} openingNames={names} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {games.length === 0 ? (
        <Card><EmptyState title="Henüz maç yok" description="Oynadığın maçları elle kaydet." action={<Button onClick={() => setForm('new')}>Yeni maç</Button>} /></Card>
      ) : (
        <>
          <div className="filters">
            <SelectField label="Oyun türü" value={tcFilter} onChange={(e) => setTcFilter(e.target.value as '' | TimeControl)}>
              <option value="">Tümü</option>
              {TIME_CONTROLS.map((t) => <option key={t} value={t}>{TC_LABELS[t]}</option>)}
            </SelectField>
            <SelectField label="Sonuç" value={resultFilter} onChange={(e) => setResultFilter(e.target.value as '' | GameResult)}>
              <option value="">Tümü</option>
              {Object.entries(RESULT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </SelectField>
          </div>
          {list.length === 0 ? (
            <Card><EmptyState title="Eşleşen maç yok" description="Filtreleri değiştirmeyi dene." /></Card>
          ) : (
            <>
              <ul className="session-list">
                {list.slice(0, visible).map((g) => {
                  const delta = deltas.get(g.id);
                  const open = expanded === g.id;
                  return (
                    <li key={g.id} className="session">
                      <div className="session-main">
                        <button type="button" className="task-title" aria-expanded={open} onClick={() => setExpanded(open ? null : g.id)}>
                          {RESULT_LABELS[g.result]} · {TC_LABELS[g.time_control]}
                        </button>
                        <div className="task-meta">
                          <span className="badge">{formatDate(g.played_on)}</span>
                          {g.color && <span className="badge">{COLOR_LABELS[g.color]}</span>}
                          {g.opponent_rating && <span className="badge">Rakip {g.opponent_rating}</span>}
                          {g.rating_after && <span className="badge">Rating {g.rating_after}{delta !== undefined ? ` (${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)})` : ''}</span>}
                          {g.opening && <span className="badge">{g.opening}</span>}
                        </div>
                        {open && <div className="habit-detail">{g.analysis_notes ? <p className="task-desc">{g.analysis_notes}</p> : <p className="muted">Analiz notu yok.</p>}</div>}
                      </div>
                      <div className="task-actions">
                        <Button variant="secondary" onClick={() => setForm(g)} disabled={busyId === g.id}>Düzenle</Button>
                        <Button variant="secondary" onClick={() => remove(g)} disabled={busyId === g.id}>Sil</Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {list.length > visible && <Button variant="secondary" onClick={() => setVisible((v) => v + 30)}>Daha fazla göster ({list.length - visible})</Button>}
            </>
          )}
        </>
      )}
    </>
  );
}

/* ---------------- Hedefler ---------------- */
export function ChessGoalsTab({ chess }: { chess: ChessApi }) {
  const { toast, busyId, guarded } = useGuard();
  const [form, setForm] = useState<ChessGoal | 'new' | null>(null);
  const ratings = useMemo(() => currentRatings(chess.games), [chess.games]);

  async function save(input: ChessGoalInput) {
    if (form === 'new') {
      await chess.addGoal(input);
      toast.push('success', 'Hedef eklendi.');
    } else if (form) {
      await chess.editGoal(form.id, input);
      toast.push('success', 'Hedef güncellendi.');
    }
    setForm(null);
  }

  return (
    <>
      <div className="page-head">
        <h2>Satranç hedefleri</h2>
        <Button onClick={() => setForm('new')}>Yeni hedef</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni hedef' : 'Hedefi düzenle'}>
          <ChessGoalForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {chess.goals.length === 0 ? (
        <Card><EmptyState title="Henüz hedef yok" description="Rating hedefi veya alışkanlık hedefi (ör. haftada 10 maç) ekleyebilirsin." /></Card>
      ) : (
        <ul className="share-list">
          {chess.goals.map((g) => {
            const st = goalStatus(g, ratings);
            return (
              <li key={g.id} className="card">
                <div className="goal-head">
                  <strong className={g.achieved_at ? 'subtask-done' : ''}>{g.description}</strong>
                  <span>{g.achieved_at ? 'Ulaşıldı ✓' : st.reached ? 'Rating hedefine ulaştın' : ''}</span>
                </div>
                <div className="task-meta">
                  {g.time_control && <span className="badge">{TC_LABELS[g.time_control]}</span>}
                  {g.target_rating && <span className="badge">Hedef {g.target_rating}</span>}
                  {st.current !== null && <span className="badge">Mevcut {st.current}{st.remaining ? ` · kalan ${st.remaining}` : ''}</span>}
                  {g.target_rating && g.time_control && st.current === null && <span className="badge">Bu oyun türünde rating yok</span>}
                  {g.target_date && <span className="badge">Tarih {formatDate(g.target_date)}</span>}
                </div>
                <div className="task-actions">
                  <Button variant="secondary" disabled={busyId === g.id} onClick={() => void guarded(g.id, () => chess.toggleGoal(g.id, !g.achieved_at), 'Durum güncellenemedi.')}>
                    {g.achieved_at ? 'Geri al' : 'Ulaşıldı olarak işaretle'}
                  </Button>
                  <Button variant="secondary" disabled={busyId === g.id} onClick={() => setForm(g)}>Düzenle</Button>
                  <Button variant="secondary" disabled={busyId === g.id} onClick={() => {
                    if (!window.confirm('Bu hedef silinecek. Devam edilsin mi?')) return;
                    void guarded(g.id, async () => { await chess.removeGoal(g.id); toast.push('success', 'Hedef silindi.'); }, 'Hedef silinemedi.');
                  }}>Sil</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ---------------- Açılışlar ---------------- */
export function OpeningsTab({ chess }: { chess: ChessApi }) {
  const { toast, busyId, guarded } = useGuard();
  const [form, setForm] = useState<Opening | 'new' | null>(null);
  const stats = useMemo(() => openingStats(chess.games), [chess.games]);
  const statOf = (name: string) => stats.find((s) => s.name.toLocaleLowerCase('tr') === name.trim().toLocaleLowerCase('tr'));

  async function save(input: OpeningInput) {
    if (form === 'new') {
      await chess.addOpening(input);
      toast.push('success', 'Açılış eklendi.');
    } else if (form) {
      await chess.editOpening(form.id, input);
      toast.push('success', 'Açılış güncellendi.');
    }
    setForm(null);
  }

  return (
    <>
      <div className="page-head">
        <h2>Açılış notları</h2>
        <Button onClick={() => setForm('new')}>Yeni açılış</Button>
      </div>
      {form && (
        <Card title={form === 'new' ? 'Yeni açılış' : 'Açılışı düzenle'}>
          <OpeningForm key={form === 'new' ? 'new' : form.id} initial={form === 'new' ? undefined : form} onSubmit={save} onCancel={() => setForm(null)} />
        </Card>
      )}
      {chess.openings.length === 0 ? (
        <Card><EmptyState title="Henüz açılış notu yok" description="Repertuvarındaki açılışlar için not tut. Maç eklerken aynı adı yazarsan istatistikler otomatik eşleşir." /></Card>
      ) : (
        <ul className="subject-list">
          {chess.openings.map((o) => {
            const st = statOf(o.name);
            return (
              <li key={o.id} className="subject">
                <div className="habit-head">
                  <strong>{o.name}</strong>
                  <div className="task-meta">
                    <span className="badge">{st ? `${st.total} maç · ${st.wins}G ${st.draws}B ${st.losses}M${st.winRate !== null ? ` · %${st.winRate}` : ''}` : 'Henüz maç yok'}</span>
                  </div>
                </div>
                {o.notes && <p className="task-desc">{o.notes}</p>}
                <div className="task-actions">
                  <Button variant="secondary" disabled={busyId === o.id} onClick={() => setForm(o)}>Düzenle</Button>
                  <Button variant="secondary" disabled={busyId === o.id} onClick={() => {
                    if (!window.confirm(`"${o.name}" açılış notu silinecek. Maç kayıtların silinmez. Devam edilsin mi?`)) return;
                    void guarded(o.id, async () => { await chess.removeOpening(o.id); toast.push('success', 'Açılış silindi.'); }, 'Açılış silinemedi.');
                  }}>Sil</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

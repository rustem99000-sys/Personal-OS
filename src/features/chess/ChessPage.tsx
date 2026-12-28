import { useState } from 'react';
import { todayISO } from '../../lib/dates';
import { safeTimeZone } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Spinner } from '../../ui/Spinner';
import { useProfile } from '../profile/useProfile';
import { ChessGoalsTab, ChessSummaryTab, GamesTab, OpeningsTab } from './ChessTabs';
import { useChess } from './useChess';

type Tab = 'summary' | 'games' | 'goals' | 'openings';
const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Özet' },
  { id: 'games', label: 'Maçlar' },
  { id: 'goals', label: 'Hedefler' },
  { id: 'openings', label: 'Açılışlar' },
];

export default function ChessPage() {
  const { profile } = useProfile();
  const today = todayISO(safeTimeZone(profile?.timezone));
  const chess = useChess();
  const [tab, setTab] = useState<Tab>('summary');

  return (
    <>
      <div className="page-head">
        <h1>Satranç</h1>
      </div>
      {chess.loading ? (
        <Spinner />
      ) : chess.error ? (
        <Card>
          <p className="form-error" role="alert">{chess.error}</p>
          <Button variant="secondary" onClick={() => void chess.reload()}>Tekrar dene</Button>
        </Card>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Satranç bölümleri">
            {TABS.map((t) => <button key={t.id} type="button" className="tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
          </div>
          {tab === 'summary' && <ChessSummaryTab chess={chess} today={today} />}
          {tab === 'games' && <GamesTab chess={chess} today={today} />}
          {tab === 'goals' && <ChessGoalsTab chess={chess} />}
          {tab === 'openings' && <OpeningsTab chess={chess} />}
          <p className="muted cal-note">Maçlar elle girilir. Chess.com veya Lichess ile otomatik bağlantı yoktur; bu tür bir entegrasyon yalnızca resmi API ve gerekli izinler varsa eklenir.</p>
        </>
      )}
    </>
  );
}

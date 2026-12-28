import { useMemo, useState } from 'react';
import { addMonths, todayISO } from '../../lib/dates';
import { CURRENCIES } from '../../lib/money';
import { safeTimeZone } from '../../lib/zoned';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { SelectField } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { formatMonthTitle } from '../calendar/calendarLogic';
import { useProfile } from '../profile/useProfile';
import { BudgetTab } from './BudgetTab';
import { CategoriesTab } from './CategoriesTab';
import { FinSummaryTab } from './FinSummaryTab';
import { SavingsTab } from './SavingsTab';
import { TransactionsTab } from './TransactionsTab';
import { monthRange, monthStart } from './financeLogic';
import { useFinance } from './useFinance';

type Tab = 'summary' | 'transactions' | 'budget' | 'savings' | 'categories';
const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Özet' },
  { id: 'transactions', label: 'İşlemler' },
  { id: 'budget', label: 'Bütçe' },
  { id: 'savings', label: 'Birikim' },
  { id: 'categories', label: 'Kategoriler' },
];

export default function FinancePage() {
  const { profile } = useProfile();
  const today = todayISO(safeTimeZone(profile?.timezone));
  const fin = useFinance();
  const [tab, setTab] = useState<Tab>('summary');
  const [monthChoice, setMonthChoice] = useState<string | null>(null);
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(null);

  const month = monthChoice ?? monthStart(today);
  const currency = currencyChoice ?? profile?.currency ?? 'TRY';
  const currencies = useMemo(() => {
    const set = new Set<string>([...CURRENCIES, currency]);
    for (const t of fin.transactions) set.add(t.currency);
    for (const b of fin.budgets) set.add(b.currency);
    for (const g of fin.goals) set.add(g.currency);
    return Array.from(set).sort();
  }, [fin.transactions, fin.budgets, fin.goals, currency]);
  const showPeriod = tab === 'summary' || tab === 'budget';

  return (
    <>
      <div className="page-head">
        <h1>Finans</h1>
      </div>

      {fin.loading ? (
        <Spinner />
      ) : fin.error ? (
        <Card>
          <p className="form-error" role="alert">{fin.error}</p>
          <Button variant="secondary" onClick={() => void fin.reload()}>Tekrar dene</Button>
        </Card>
      ) : (
        <>
          <div className="tabs" role="group" aria-label="Finans bölümleri">
            {TABS.map((t) => (
              <button key={t.id} type="button" className="tab" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>

          <div className="cal-toolbar">
            {showPeriod ? (
              <div className="cal-nav">
                <Button variant="secondary" aria-label="Önceki ay" onClick={() => setMonthChoice(addMonths(month, -1))}>‹</Button>
                <Button variant="secondary" onClick={() => setMonthChoice(null)}>Bu ay</Button>
                <Button variant="secondary" aria-label="Sonraki ay" onClick={() => setMonthChoice(addMonths(month, 1))}>›</Button>
              </div>
            ) : <span />}
            {showPeriod && <h2 className="cal-title" aria-live="polite">{formatMonthTitle(month)}</h2>}
            <SelectField label="Para birimi" value={currency} onChange={(e) => setCurrencyChoice(e.target.value)}>
              {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </SelectField>
          </div>

          {tab === 'summary' && <FinSummaryTab fin={fin} month={month} currency={currency} today={today} />}
          {tab === 'transactions' && (
            <TransactionsTab fin={fin} today={today} month={monthRange(monthStart(today))[0]} monthEnd={monthRange(monthStart(today))[1]} currency={currency} currencies={currencies} />
          )}
          {tab === 'budget' && <BudgetTab fin={fin} month={month} currency={currency} today={today} />}
          {tab === 'savings' && <SavingsTab fin={fin} today={today} currency={currency} />}
          {tab === 'categories' && <CategoriesTab fin={fin} />}
        </>
      )}
    </>
  );
}

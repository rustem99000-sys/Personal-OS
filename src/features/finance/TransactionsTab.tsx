import { useMemo, useState } from 'react';
import { RECURRENCE_LABELS, formatDate, isRecurrence } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { formatMoney } from '../../lib/money';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, SelectField } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { TransactionForm } from './FinanceForms';
import { expandTransactions, filterOccurrences, summarize } from './financeLogic';
import type { OccFilters, Occurrence } from './financeLogic';
import { KIND_LABELS } from './types';
import type { Transaction, TransactionInput, TxKind } from './types';
import type { FinanceApi } from './useFinance';

const PAGE = 50;

export function TransactionsTab({ fin, today, month, monthEnd, currency, currencies }: {
  fin: FinanceApi; today: string; month: string; monthEnd: string; currency: string; currencies: string[];
}) {
  const toast = useToast();
  const { transactions, categories } = fin;
  const [from, setFrom] = useState(month);
  const [to, setTo] = useState(monthEnd);
  const [kind, setKind] = useState<'' | TxKind>('');
  const [categoryId, setCategoryId] = useState('');
  const [query, setQuery] = useState('');
  const [allCurrencies, setAllCurrencies] = useState(false);
  const [form, setForm] = useState<Transaction | 'new' | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filters: OccFilters = { kind, categoryId, query, currency: allCurrencies ? '' : currency };
  const rangeOk = from !== '' && to !== '' && from <= to;
  const occs = useMemo(() => (rangeOk ? expandTransactions(transactions, from, to, today) : []), [transactions, from, to, today, rangeOk]);
  const list = useMemo(() => filterOccurrences(occs, filters), [occs, kind, categoryId, query, allCurrencies, currency]); // eslint-disable-line react-hooks/exhaustive-deps
  const totalsByCurrency = useMemo(() => {
    const cur = Array.from(new Set(list.map((o) => o.tx.currency))).sort();
    return cur.map((c) => ({ currency: c, totals: summarize(list, c) }));
  }, [list]);
  const catName = (id: string | null) => (id === null ? 'Kategorisiz' : categories.find((c) => c.id === id)?.name ?? 'Silinmiş kategori');

  async function save(input: TransactionInput) {
    if (form === 'new') {
      await fin.addTransaction(input);
      toast.push('success', 'İşlem eklendi.');
    } else if (form) {
      await fin.editTransaction(form.id, input);
      toast.push('success', 'İşlem güncellendi.');
    }
    setForm(null);
  }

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

  function remove(tx: Transaction) {
    const extra = tx.recurrence_rule ? ' Bu bir tekrarlayan seri; silersen geçmiş tekrarları da raporlardan kalkar. Geçmişi korumak için "Tekrarı bitir" seçeneğini kullan.' : '';
    if (!window.confirm(`Bu işlem kalıcı olarak silinecek.${extra} Devam edilsin mi?`)) return;
    void guarded(tx.id, async () => {
      await fin.removeTransaction(tx.id);
      toast.push('success', 'İşlem silindi.');
    }, 'İşlem silinemedi.');
  }

  function stop(tx: Transaction) {
    if (!window.confirm('Bu seri bugünden sonra yeni işlem üretmeyecek. Geçmiş kayıtlar korunur. Devam edilsin mi?')) return;
    void guarded(tx.id, async () => {
      await fin.stopRecurrence(tx.id, today);
      toast.push('success', 'Tekrar bitirildi.');
    }, 'Tekrar bitirilemedi.');
  }

  const row = (o: Occurrence) => {
    const tx = o.tx;
    const rule = tx.recurrence_rule;
    const ended = tx.recurrence_end !== null && tx.recurrence_end <= today;
    return (
      <li key={o.key} className="session">
        <div className="session-main">
          <strong className={tx.kind === 'expense' ? 'neg' : 'pos'}>{tx.kind === 'expense' ? '−' : '+'}{formatMoney(tx.amountCents, tx.currency)}</strong>{' '}
          <span>{tx.description ?? catName(tx.category_id)}</span>
          <div className="task-meta">
            <span className="badge">{formatDate(o.date)}</span>
            <span className="badge">{KIND_LABELS[tx.kind]}</span>
            <span className="badge">{catName(tx.category_id)}</span>
            {isRecurrence(rule) && <span className="badge">{RECURRENCE_LABELS[rule]}{ended ? ' · bitti' : ''}</span>}
          </div>
        </div>
        <div className="task-actions">
          <Button variant="secondary" onClick={() => setForm(tx)} disabled={busyId === tx.id}>Düzenle</Button>
          {isRecurrence(rule) && !ended && tx.occurred_on <= today && (
            <Button variant="secondary" onClick={() => stop(tx)} disabled={busyId === tx.id}>Tekrarı bitir</Button>
          )}
          <Button variant="secondary" onClick={() => remove(tx)} disabled={busyId === tx.id}>Sil</Button>
        </div>
      </li>
    );
  };

  return (
    <>
      <div className="page-head">
        <h2>İşlemler</h2>
        <Button onClick={() => setForm('new')}>Yeni işlem</Button>
      </div>

      {form && (
        <Card title={form === 'new' ? 'Yeni işlem' : 'İşlemi düzenle'}>
          <TransactionForm
            key={form === 'new' ? 'new' : form.id}
            categories={categories}
            initial={form === 'new' ? undefined : form}
            defaultDate={today}
            defaultCurrency={currency}
            currencies={currencies}
            onSubmit={save}
            onCancel={() => setForm(null)}
          />
        </Card>
      )}

      <Card title="Filtreler">
        <div className="filters">
          <Field label="Başlangıç" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Field label="Bitiş" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={from !== '' && to !== '' && from > to ? 'Bitiş, başlangıçtan önce olamaz.' : undefined} />
          <SelectField label="Tür" value={kind} onChange={(e) => setKind(e.target.value as '' | TxKind)}>
            <option value="">Tümü</option>
            <option value="expense">{KIND_LABELS.expense}</option>
            <option value="income">{KIND_LABELS.income}</option>
          </SelectField>
          <SelectField label="Kategori" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Tümü</option>
            <option value="none">Kategorisiz</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({KIND_LABELS[c.kind]})</option>)}
          </SelectField>
          <Field label="Açıklamada ara" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <label className="radio"><input type="checkbox" checked={allCurrencies} onChange={(e) => setAllCurrencies(e.target.checked)} /> Tüm para birimlerini göster (şu an yalnızca {currency})</label>
      </Card>

      {!rangeOk ? (
        <Card><p className="muted">Geçerli bir tarih aralığı seç.</p></Card>
      ) : transactions.length === 0 ? (
        <Card><EmptyState title="Henüz işlem yok" description="İlk gelir veya giderini ekleyerek başla." action={<Button onClick={() => setForm('new')}>Yeni işlem</Button>} /></Card>
      ) : list.length === 0 ? (
        <Card><EmptyState title="Eşleşen işlem yok" description="Tarih aralığını veya filtreleri değiştirmeyi dene." /></Card>
      ) : (
        <>
          <div className="grid stat-grid">
            {totalsByCurrency.map((t) => (
              <div key={t.currency} className="card stat">
                <span className="muted">{t.currency} · {list.filter((o) => o.tx.currency === t.currency).length} işlem</span>
                <span>Gelir <strong>{formatMoney(t.totals.incomeCents, t.currency)}</strong></span>
                <span>Gider <strong>{formatMoney(t.totals.expenseCents, t.currency)}</strong></span>
                <span>Net <strong className={t.totals.netCents < 0 ? 'neg' : ''}>{formatMoney(t.totals.netCents, t.currency)}</strong></span>
              </div>
            ))}
          </div>
          <ul className="session-list">{list.slice(0, visible).map(row)}</ul>
          {list.length > visible && <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE)}>Daha fazla göster ({list.length - visible})</Button>}
        </>
      )}
    </>
  );
}

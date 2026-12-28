import { useState } from 'react';
import type { FormEvent } from 'react';
import { RECURRENCE_LABELS } from '../../lib/dates';
import { dataErrorMessage } from '../../lib/errors';
import { CURRENCIES, centsToInput } from '../../lib/money';
import { Button } from '../../ui/Button';
import { Field, SelectField } from '../../ui/Field';
import {
  validateBudgetForm, validateCategoryForm, validateContributionForm, validateGoalForm, validateTransactionForm,
} from './financeValidation';
import type {
  BudgetFormErrors, CategoryFormErrors, ContributionFormErrors, GoalFormErrors, TxFormErrors, TxFormValues,
} from './financeValidation';
import { KIND_LABELS } from './types';
import type {
  Budget, BudgetInput, CategoryInput, ContributionInput, FinCategory, GoalInput, SavingsGoal, Transaction, TransactionInput,
} from './types';

function useSubmit<T>(run: (input: T) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  async function submit(input: T) {
    setBusy(true);
    setFormError(undefined);
    try {
      await run(input);
    } catch (err) {
      setFormError(dataErrorMessage(err));
      setBusy(false);
    }
  }
  return { busy, formError, setFormError, submit };
}

function CurrencyOptions({ currencies }: { currencies: string[] }) {
  return <>{currencies.map((c) => <option key={c} value={c}>{c}</option>)}</>;
}

function Actions({ busy, submitLabel, onCancel }: { busy: boolean; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="form-actions">
      <Button type="submit" loading={busy}>{submitLabel}</Button>
      <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
    </div>
  );
}

/* ---------- İşlem ---------- */
export function TransactionForm({ categories, initial, defaultDate, defaultCurrency, currencies, onSubmit, onCancel }: {
  categories: FinCategory[]; initial?: Transaction; defaultDate: string; defaultCurrency: string; currencies: string[];
  onSubmit: (input: TransactionInput) => Promise<void>; onCancel: () => void;
}) {
  const locked = initial?.recurrence_rule != null;
  const [values, setValues] = useState<TxFormValues>(() => ({
    kind: initial?.kind ?? 'expense',
    amount: initial ? centsToInput(initial.amountCents) : '',
    currency: initial?.currency ?? defaultCurrency,
    categoryId: initial?.category_id ?? '',
    date: initial?.occurred_on ?? defaultDate,
    description: initial?.description ?? '',
    recurrence: initial?.recurrence_rule ?? '',
    recurrenceEnd: initial?.recurrence_end ?? '',
  }));
  const [errors, setErrors] = useState<TxFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);
  const set = <K extends keyof TxFormValues>(k: K, v: TxFormValues[K]) => setValues((p) => ({ ...p, [k]: v }));
  const kindCategories = categories.filter((c) => c.kind === values.kind);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateTransactionForm(values, categories, currencies);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'İşlemi düzenle' : 'Yeni işlem'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      {locked && <p className="hint">Tekrarlayan işlemde tutar, tarih ve tekrar değiştirilemez; geçmiş kayıtlar bozulmasın diye. Tutarı değiştirmek için tekrarı bitirip yenisini oluştur.</p>}
      <div className="form-row">
        <SelectField label="Tür" value={values.kind} disabled={locked} onChange={(e) => setValues((p) => ({ ...p, kind: e.target.value, categoryId: '' }))} error={errors.kind}>
          <option value="expense">{KIND_LABELS.expense}</option>
          <option value="income">{KIND_LABELS.income}</option>
        </SelectField>
        <Field label="Tutar" inputMode="decimal" value={values.amount} disabled={locked} onChange={(e) => set('amount', e.target.value)} error={errors.amount} hint="Örn. 1234,50" autoFocus />
        <SelectField label="Para birimi" value={values.currency} disabled={locked} onChange={(e) => set('currency', e.target.value)} error={errors.currency}>
          <CurrencyOptions currencies={currencies} />
        </SelectField>
      </div>
      <div className="form-row">
        <Field label="Tarih" type="date" value={values.date} disabled={locked} onChange={(e) => set('date', e.target.value)} error={errors.date} />
        <SelectField label="Kategori" value={values.categoryId} onChange={(e) => set('categoryId', e.target.value)} error={errors.categoryId}>
          <option value="">Kategorisiz</option>
          {kindCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
      </div>
      <Field label="Açıklama" value={values.description} maxLength={200} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      <div className="form-row">
        <SelectField label="Tekrar" value={values.recurrence} disabled={locked} onChange={(e) => set('recurrence', e.target.value)} error={errors.recurrence}>
          <option value="">Tekrarlama</option>
          {Object.entries(RECURRENCE_LABELS).map(([rule, label]) => <option key={rule} value={rule}>{label}</option>)}
        </SelectField>
        {values.recurrence && (
          <Field label="Tekrar bitiş tarihi (isteğe bağlı)" type="date" value={values.recurrenceEnd} onChange={(e) => set('recurrenceEnd', e.target.value)} error={errors.recurrenceEnd} />
        )}
      </div>
      {values.recurrence && <p className="hint">Tekrarlar kaydedilmez, tarihe göre hesaplanır ve yalnızca bugüne kadar gerçekleşmiş sayılır.</p>}
      <Actions busy={busy} submitLabel={initial ? 'Kaydet' : 'İşlemi ekle'} onCancel={onCancel} />
    </form>
  );
}

/* ---------- Bütçe ---------- */
export function BudgetForm({ month, currency, expenseCategories, initial, onSubmit, onCancel }: {
  month: string; currency: string; expenseCategories: FinCategory[]; initial?: Budget;
  onSubmit: (input: BudgetInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState({ categoryId: initial?.category_id ?? '', amount: initial ? centsToInput(initial.amountCents) : '', currency: initial?.currency ?? currency });
  const [errors, setErrors] = useState<BudgetFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateBudgetForm(values, month, expenseCategories);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label="Bütçe">
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <SelectField label="Kapsam" value={values.categoryId} disabled={!!initial} onChange={(e) => setValues((p) => ({ ...p, categoryId: e.target.value }))} error={errors.categoryId}>
          <option value="">Genel (tüm giderler)</option>
          {expenseCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <Field label="Aylık bütçe" inputMode="decimal" value={values.amount} onChange={(e) => setValues((p) => ({ ...p, amount: e.target.value }))} error={errors.amount} hint="Örn. 5000" autoFocus />
        <SelectField label="Para birimi" value={values.currency} disabled={!!initial} onChange={(e) => setValues((p) => ({ ...p, currency: e.target.value }))} error={errors.currency}>
          <CurrencyOptions currencies={CURRENCIES} />
        </SelectField>
      </div>
      <p className="hint">Aynı ay, kapsam ve para birimi için bütçe varsa üzerine yazılır.</p>
      <Actions busy={busy} submitLabel="Kaydet" onCancel={onCancel} />
    </form>
  );
}

/* ---------- Birikim hedefi ---------- */
export function GoalForm({ initial, defaultCurrency, onSubmit, onCancel }: {
  initial?: SavingsGoal; defaultCurrency: string; onSubmit: (input: GoalInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState({
    name: initial?.name ?? '', target: initial ? centsToInput(initial.targetCents) : '',
    currency: initial?.currency ?? defaultCurrency, targetDate: initial?.target_date ?? '',
  });
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateGoalForm(values);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'Hedefi düzenle' : 'Yeni birikim hedefi'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Hedef adı" value={values.name} maxLength={120} onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))} error={errors.name} autoFocus />
      <div className="form-row">
        <Field label="Hedef tutar" inputMode="decimal" value={values.target} onChange={(e) => setValues((p) => ({ ...p, target: e.target.value }))} error={errors.target} hint="Örn. 25000" />
        <SelectField label="Para birimi" value={values.currency} disabled={!!initial} onChange={(e) => setValues((p) => ({ ...p, currency: e.target.value }))} error={errors.currency}>
          <CurrencyOptions currencies={CURRENCIES} />
        </SelectField>
        <Field label="Hedef tarih (isteğe bağlı)" type="date" value={values.targetDate} onChange={(e) => setValues((p) => ({ ...p, targetDate: e.target.value }))} />
      </div>
      <Actions busy={busy} submitLabel={initial ? 'Kaydet' : 'Hedefi ekle'} onCancel={onCancel} />
    </form>
  );
}

export function ContributionForm({ goalId, defaultDate, onSubmit, onCancel }: {
  goalId: string; defaultDate: string; onSubmit: (input: ContributionInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState({ amount: '', date: defaultDate, note: '' });
  const [errors, setErrors] = useState<ContributionFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateContributionForm(values, goalId);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label="Birikim ekle">
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Tutar" inputMode="decimal" value={values.amount} onChange={(e) => setValues((p) => ({ ...p, amount: e.target.value }))} error={errors.amount} hint="Para çekmek için eksi yaz (ör. -200)" autoFocus />
        <Field label="Tarih" type="date" value={values.date} onChange={(e) => setValues((p) => ({ ...p, date: e.target.value }))} error={errors.date} />
        <Field label="Not" value={values.note} maxLength={200} onChange={(e) => setValues((p) => ({ ...p, note: e.target.value }))} error={errors.note} />
      </div>
      <Actions busy={busy} submitLabel="Ekle" onCancel={onCancel} />
    </form>
  );
}

/* ---------- Kategori ---------- */
export function CategoryForm({ initial, onSubmit, onCancel }: {
  initial?: FinCategory; onSubmit: (input: CategoryInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState({ name: initial?.name ?? '', kind: initial?.kind ?? 'expense' });
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateCategoryForm(values);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'Kategoriyi düzenle' : 'Yeni kategori'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <Field label="Kategori adı" value={values.name} maxLength={80} onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))} error={errors.name} autoFocus />
        <SelectField label="Tür" value={values.kind} onChange={(e) => setValues((p) => ({ ...p, kind: e.target.value as 'income' | 'expense' }))} error={errors.kind}>
          <option value="expense">{KIND_LABELS.expense}</option>
          <option value="income">{KIND_LABELS.income}</option>
        </SelectField>
      </div>
      {initial && <p className="hint">Türü değiştirirsen bu kategorideki işlemler türle uyuşmayabilir.</p>}
      <Actions busy={busy} submitLabel={initial ? 'Kaydet' : 'Kategoriyi ekle'} onCancel={onCancel} />
    </form>
  );
}

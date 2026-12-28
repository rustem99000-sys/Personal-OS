import { useState } from 'react';
import type { FormEvent } from 'react';
import { dataErrorMessage } from '../../lib/errors';
import { Button } from '../../ui/Button';
import { Field, SelectField, TextAreaField } from '../../ui/Field';
import { validateChessGoalForm, validateGameForm, validateOpeningForm } from './chessValidation';
import type { GameFormErrors, GameFormValues, GoalFormErrors, OpeningFormErrors } from './chessValidation';
import { COLOR_LABELS, RESULT_LABELS, TC_LABELS, TIME_CONTROLS } from './types';
import type { ChessGame, ChessGoal, ChessGoalInput, GameInput, Opening, OpeningInput } from './types';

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
  return { busy, formError, submit };
}

function Actions({ busy, label, onCancel }: { busy: boolean; label: string; onCancel: () => void }) {
  return (
    <div className="form-actions">
      <Button type="submit" loading={busy}>{label}</Button>
      <Button variant="secondary" onClick={onCancel} disabled={busy}>Vazgeç</Button>
    </div>
  );
}

export function GameForm({ initial, defaultDate, defaultTc, openingNames, onSubmit, onCancel }: {
  initial?: ChessGame; defaultDate: string; defaultTc: string; openingNames: string[]; onSubmit: (i: GameInput) => Promise<void>; onCancel: () => void;
}) {
  const [values, setValues] = useState<GameFormValues>({
    timeControl: initial?.time_control ?? defaultTc, result: initial?.result ?? 'win', date: initial?.played_on ?? defaultDate,
    color: initial?.color ?? '', opponentRating: initial?.opponent_rating ? String(initial.opponent_rating) : '',
    ratingAfter: initial?.rating_after ? String(initial.rating_after) : '', opening: initial?.opening ?? '', notes: initial?.analysis_notes ?? '',
  });
  const [errors, setErrors] = useState<GameFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);
  const set = (k: keyof GameFormValues, v: string) => setValues((p) => ({ ...p, [k]: v }));

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateGameForm(values);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'Maçı düzenle' : 'Yeni maç'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <div className="form-row">
        <SelectField label="Oyun türü" value={values.timeControl} onChange={(e) => set('timeControl', e.target.value)} error={errors.timeControl}>
          {TIME_CONTROLS.map((t) => <option key={t} value={t}>{TC_LABELS[t]}</option>)}
        </SelectField>
        <SelectField label="Sonuç" value={values.result} onChange={(e) => set('result', e.target.value)} error={errors.result}>
          {Object.entries(RESULT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
        <Field label="Tarih" type="date" value={values.date} onChange={(e) => set('date', e.target.value)} error={errors.date} />
      </div>
      <div className="form-row">
        <SelectField label="Renk (isteğe bağlı)" value={values.color} onChange={(e) => set('color', e.target.value)} error={errors.color}>
          <option value="">Belirtilmedi</option>
          {Object.entries(COLOR_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </SelectField>
        <Field label="Rakip rating (isteğe bağlı)" type="number" inputMode="numeric" min={1} value={values.opponentRating} onChange={(e) => set('opponentRating', e.target.value)} error={errors.opponentRating} />
        <Field label="Maç sonrası rating (isteğe bağlı)" type="number" inputMode="numeric" min={1} value={values.ratingAfter} onChange={(e) => set('ratingAfter', e.target.value)} error={errors.ratingAfter} hint="Rating grafiği bu değerden çıkar." />
      </div>
      <Field label="Açılış (isteğe bağlı)" list="opening-names" value={values.opening} maxLength={100} onChange={(e) => set('opening', e.target.value)} error={errors.opening} />
      <datalist id="opening-names">{openingNames.map((n) => <option key={n} value={n} />)}</datalist>
      <TextAreaField label="Analiz notları" value={values.notes} onChange={(e) => set('notes', e.target.value)} error={errors.notes} />
      <Actions busy={busy} label={initial ? 'Kaydet' : 'Maçı ekle'} onCancel={onCancel} />
    </form>
  );
}

export function ChessGoalForm({ initial, onSubmit, onCancel }: { initial?: ChessGoal; onSubmit: (i: ChessGoalInput) => Promise<void>; onCancel: () => void }) {
  const [values, setValues] = useState({
    timeControl: initial?.time_control ?? '', description: initial?.description ?? '',
    targetRating: initial?.target_rating ? String(initial.target_rating) : '', targetDate: initial?.target_date ?? '',
  });
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateChessGoalForm(values);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'Hedefi düzenle' : 'Yeni hedef'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Hedef" value={values.description} maxLength={200} onChange={(e) => setValues((p) => ({ ...p, description: e.target.value }))} error={errors.description} autoFocus />
      <div className="form-row">
        <SelectField label="Oyun türü (isteğe bağlı)" value={values.timeControl} onChange={(e) => setValues((p) => ({ ...p, timeControl: e.target.value }))} error={errors.timeControl}>
          <option value="">Belirtilmedi</option>
          {TIME_CONTROLS.map((t) => <option key={t} value={t}>{TC_LABELS[t]}</option>)}
        </SelectField>
        <Field label="Hedef rating (isteğe bağlı)" type="number" inputMode="numeric" min={1} value={values.targetRating} onChange={(e) => setValues((p) => ({ ...p, targetRating: e.target.value }))} error={errors.targetRating} />
        <Field label="Hedef tarih (isteğe bağlı)" type="date" value={values.targetDate} onChange={(e) => setValues((p) => ({ ...p, targetDate: e.target.value }))} />
      </div>
      <Actions busy={busy} label={initial ? 'Kaydet' : 'Hedefi ekle'} onCancel={onCancel} />
    </form>
  );
}

export function OpeningForm({ initial, onSubmit, onCancel }: { initial?: Opening; onSubmit: (i: OpeningInput) => Promise<void>; onCancel: () => void }) {
  const [values, setValues] = useState({ name: initial?.name ?? '', notes: initial?.notes ?? '' });
  const [errors, setErrors] = useState<OpeningFormErrors>({});
  const { busy, formError, submit } = useSubmit(onSubmit);

  function handle(e: FormEvent) {
    e.preventDefault();
    const { errors: found, input } = validateOpeningForm(values);
    setErrors(found);
    if (input) void submit(input);
  }

  return (
    <form onSubmit={handle} noValidate aria-label={initial ? 'Açılışı düzenle' : 'Yeni açılış'}>
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <Field label="Açılış adı" value={values.name} maxLength={100} onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))} error={errors.name} autoFocus />
      <TextAreaField label="Notlar (hamleler, planlar, tuzaklar)" value={values.notes} onChange={(e) => setValues((p) => ({ ...p, notes: e.target.value }))} error={errors.notes} />
      <Actions busy={busy} label={initial ? 'Kaydet' : 'Açılışı ekle'} onCancel={onCancel} />
    </form>
  );
}

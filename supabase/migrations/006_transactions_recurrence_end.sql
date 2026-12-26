-- Supabase'e uygulandı (2026-12-24). Kayıt amaçlı kopya.
-- Tekrarlayan işlemlerin bitiş tarihi (boşsa süresiz). Tekrarlar saklanmaz, tarihe göre hesaplanır; geçmiş korunur.
alter table public.transactions add column if not exists recurrence_end date;
alter table public.transactions add constraint transactions_recurrence_end_check
  check (recurrence_end is null or recurrence_end >= occurred_on);
alter table public.transactions add constraint transactions_recurrence_rule_check
  check (recurrence_rule is null or recurrence_rule in ('FREQ=DAILY','FREQ=WEEKLY','FREQ=MONTHLY'));

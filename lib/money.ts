// Para değerleri kuruş (tam sayı) olarak hesaplanır; ondalık kayma olmaz. Veritabanı sütunları numeric(14,2).
export const CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'];

const MAX_CENTS = 99_999_999_999_999; // 999.999.999.999,99

/** "1234,50" veya "1234.5" -> kuruş. Binlik ayracı kabul edilmez. Geçersizse null. */
export function parseMoney(raw: string, opts?: { allowNegative?: boolean }): number | null {
  const m = /^(-)?(\d+)(?:[.,](\d{1,2}))?$/.exec(raw.trim());
  if (!m) return null;
  if (m[1] && !opts?.allowNegative) return null;
  const whole = Number(m[2]);
  if (!Number.isSafeInteger(whole)) return null;
  const frac = m[3] ? Number(m[3].padEnd(2, '0')) : 0;
  const cents = whole * 100 + frac;
  if (cents > MAX_CENTS) return null;
  return m[1] ? -cents : cents;
}

export function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

/** Forma geri yazmak için: 123456 -> "1234,56" */
export function centsToInput(cents: number): string {
  const abs = Math.abs(cents);
  const s = `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
  return cents < 0 ? `-${s}` : s;
}

/** Veritabanından gelen numeric (JSON sayısı) -> kuruş */
export function toCents(n: number | string): number {
  return Math.round(Number(n) * 100);
}

/** Kuruş -> veritabanına gönderilecek sayı (ör. 123456 -> 1234.56) */
export function fromCents(cents: number): number {
  return cents / 100;
}

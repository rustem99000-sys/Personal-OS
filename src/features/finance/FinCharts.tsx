import { formatMoney } from '../../lib/money';
import type { MonthPoint } from './financeLogic';

const MONTH_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export function monthLabel(month: string): string {
  return MONTH_SHORT[Number(month.slice(5, 7)) - 1] ?? month;
}

/** Aylık gelir (birincil renk) ve gider (kırmızı) çubukları. */
export function IncomeExpenseChart({ points, currency }: { points: MonthPoint[]; currency: string }) {
  const max = Math.max(0, ...points.flatMap((p) => [p.incomeCents, p.expenseCents]));
  if (points.length === 0 || max <= 0) return <p className="muted">Grafik için henüz veri yok.</p>;
  const w = 340;
  const h = 150;
  const slot = w / points.length;
  const barW = Math.min(16, slot / 2.6);
  const plotH = h - 34;
  const summary = points.map((p) => `${monthLabel(p.month)}: gelir ${formatMoney(p.incomeCents, currency)}, gider ${formatMoney(p.expenseCents, currency)}`).join('; ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Aylık gelir ve gider. ${summary}`} className="habit-chart">
      <line x1="0" y1={h - 22} x2={w} y2={h - 22} stroke="var(--border)" />
      {points.map((p, i) => {
        const cx = slot * i + slot / 2;
        const ih = (plotH * p.incomeCents) / max;
        const eh = (plotH * p.expenseCents) / max;
        return (
          <g key={p.month}>
            <rect x={cx - barW - 1} y={h - 22 - ih} width={barW} height={ih} rx="2" fill="var(--primary)">
              <title>{`${monthLabel(p.month)} gelir: ${formatMoney(p.incomeCents, currency)}`}</title>
            </rect>
            <rect x={cx + 1} y={h - 22 - eh} width={barW} height={eh} rx="2" fill="var(--danger)">
              <title>{`${monthLabel(p.month)} gider: ${formatMoney(p.expenseCents, currency)}`}</title>
            </rect>
            <text x={cx} y={h - 8} textAnchor="middle" fontSize="9" fill="var(--muted)">{monthLabel(p.month)}</text>
          </g>
        );
      })}
    </svg>
  );
}

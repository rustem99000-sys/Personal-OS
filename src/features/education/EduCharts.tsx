import { formatNet } from './examLogic';

export interface LinePoint { id: string; label: string; date: string; value: number }

export function LineChart({ points, ariaLabel, unit = 'net' }: { points: LinePoint[]; ariaLabel: string; unit?: string }) {
  if (points.length === 0) return <p className="muted">Grafik için henüz veri yok.</p>;
  const w = 320;
  const h = 150;
  const padL = 34;
  const padR = 10;
  const padT = 14;
  const padB = 26;
  const values = points.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const span = max - min || 1;
  const x = (i: number) => (points.length === 1 ? (padL + w - padR) / 2 : padL + (i * (w - padL - padR)) / (points.length - 1));
  const y = (v: number) => padT + ((max - v) * (h - padT - padB)) / span;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const summary = points.map((p) => `${p.date} ${p.label}: ${formatNet(p.value)}`).join('; ');
  const short = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${ariaLabel}. ${summary}`} className="habit-chart">
      <line x1={padL} y1={y(max)} x2={w - padR} y2={y(max)} stroke="var(--border)" />
      <line x1={padL} y1={y(min)} x2={w - padR} y2={y(min)} stroke="var(--border)" />
      <text x={padL - 4} y={y(max) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{formatNet(max)}</text>
      <text x={padL - 4} y={y(min) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{formatNet(min)}</text>
      {points.length > 1 && <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2" />}
      {points.map((p, i) => (
        <circle key={p.id} cx={x(i)} cy={y(p.value)} r="4" fill="var(--primary)">
          <title>{`${p.date} ${p.label}: ${formatNet(p.value)} ${unit}`}</title>
        </circle>
      ))}
      <text x={x(0)} y={h - 8} textAnchor={points.length === 1 ? 'middle' : 'start'} fontSize="9" fill="var(--muted)">{short(points[0].date)}</text>
      {points.length > 1 && <text x={x(points.length - 1)} y={h - 8} textAnchor="end" fontSize="9" fill="var(--muted)">{short(points[points.length - 1].date)}</text>}
    </svg>
  );
}

export interface Bar { key: string; label: string; value: number; caption: string }

export function BarChart({ bars, ariaLabel }: { bars: Bar[]; ariaLabel: string }) {
  const max = Math.max(...bars.map((b) => b.value));
  if (bars.length === 0 || max <= 0) return <p className="muted">Grafik için henüz veri yok.</p>;
  const w = 320;
  const h = 130;
  const barW = 30;
  const gap = (w - bars.length * barW) / (bars.length + 1);
  const summary = bars.map((b) => `${b.label}: ${b.caption}`).join(', ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${ariaLabel}. ${summary}`} className="habit-chart">
      <line x1="0" y1={h - 22} x2={w} y2={h - 22} stroke="var(--border)" />
      {bars.map((b, i) => {
        const bx = gap + i * (barW + gap);
        const bh = ((h - 46) * b.value) / max;
        return (
          <g key={b.key}>
            <rect x={bx} y={h - 22 - bh} width={barW} height={bh} rx="3" fill="var(--primary)">
              <title>{`${b.label}: ${b.caption}`}</title>
            </rect>
            {b.value > 0 && <text x={bx + barW / 2} y={h - 26 - bh} textAnchor="middle" fontSize="9" fill="var(--muted)">{b.caption}</text>}
            <text x={bx + barW / 2} y={h - 8} textAnchor="middle" fontSize="9" fill="var(--muted)">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

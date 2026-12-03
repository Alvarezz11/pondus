import { useId, useMemo, useState } from 'react';
import { t } from '../i18n.js';
import { addDays, fmtDateShort, fmtNum, MONTHS_SHORT, parseDate, todayStr } from '../utils.js';

const ACC = 'var(--accent)';
const ACC_TEXT = 'var(--accent-text)';

/** Mini gráfica de tendencia para las listas */
export function Sparkline({ values, width = 64, height = 26 }) {
  const id = useId();
  if (!values || values.length < 2) return <svg width={width} height={height} />;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [ (i / (values.length - 1)) * (width - 4) + 2, height - 3 - ((v - min) / span) * (height - 6) ]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" style={{ stopColor: ACC_TEXT, stopOpacity: .35 }} /><stop offset="1" style={{ stopColor: ACC_TEXT }} /></linearGradient></defs>
      <path d={d} fill="none" stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.6" style={{ fill: ACC_TEXT }} />
    </svg>
  );
}

function niceTicks(min, max, count = 3) {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / (count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

/** Gráfica de línea con área (progresión de un ejercicio) */
export function LineChart({ points, unit = 'kg', height = 190 }) {
  const id = useId();
  const [sel, setSel] = useState(null);
  const W = 320, H = height, L = 30, R = 12, T = 14, B = 24;
  const geo = useMemo(() => {
    if (!points.length) return null;
    const vals = points.map((p) => p.value);
    const ticks = niceTicks(Math.min(...vals), Math.max(...vals), 3);
    const y0 = ticks[0], y1 = ticks[ticks.length - 1];
    const t0 = parseDate(points[0].date).getTime();
    const t1 = parseDate(points[points.length - 1].date).getTime();
    const byTime = t1 > t0 && points.length > 1;
    const xs = points.map((p, i) => {
      const f = byTime ? (parseDate(p.date).getTime() - t0) / (t1 - t0) : points.length > 1 ? i / (points.length - 1) : 0.5;
      return L + f * (W - L - R);
    });
    const y = (v) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
    const pts = points.map((p, i) => [xs[i], y(p.value)]);
    return { ticks, y, pts };
  }, [points, H]);

  if (!geo) return <div className="empty">{t('Aún no hay marcas.')}</div>;
  const { ticks, y, pts } = geo;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${H - B} L${pts[0][0].toFixed(1)},${H - B} Z`;
  const labelIdx = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];
  const lastI = points.length - 1;
  const s = sel ?? null;

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = 0, bd = Infinity;
    pts.forEach((p, i) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; best = i; } });
    setSel(best);
  };

  return (
    <div className="chart chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={pick} onPointerMove={(e) => e.buttons && pick(e)} onPointerLeave={() => setSel(null)} style={{ touchAction: 'pan-y' }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: ACC, stopOpacity: .32 }} />
            <stop offset="1" style={{ stopColor: ACC, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} style={{ stroke: 'var(--border)' }} strokeDasharray="3 4" />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end">{fmtNum(t, 1)}</text>
          </g>
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" style={{ stroke: ACC_TEXT }} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={i === s ? 6 : 3.5} style={{ fill: i === s ? ACC_TEXT : 'var(--surface)', stroke: ACC_TEXT }} strokeWidth="2" />
        ))}
        {s === null && (
          <text x={pts[lastI][0] - 4} y={pts[lastI][1] + 18} textAnchor="end" style={{ fill: 'var(--text)', fontWeight: 700, fontFamily: 'var(--font-num)', fontSize: 13 }}>
            {points[lastI].label}
          </text>
        )}
        {labelIdx.map((i) => (
          <text key={i} x={pts[i][0]} y={H - 6} textAnchor={i === 0 && labelIdx.length > 1 ? 'start' : i === lastI && labelIdx.length > 1 ? 'end' : 'middle'}>
            {fmtDateShort(points[i].date)}
          </text>
        ))}
      </svg>
      {s !== null && (
        <div className="tip" style={{ left: `${Math.min(85, Math.max(15, (pts[s][0] / W) * 100))}%`, top: `${(pts[s][1] / H) * 100}%` }}>
          <b>{points[s].label}</b> <span className="muted">· {fmtDateShort(points[s].date, true)}</span>
        </div>
      )}
    </div>
  );
}

/** Barras de días por semana con línea de objetivo */
export function WeekBars({ weeks, goal }) {
  const [sel, setSel] = useState(null);
  const W = 320, H = 170, L = 20, R = 6, T = 10, B = 22;
  const max = Math.max(goal ? goal + 1 : 0, 4, ...weeks.map((w) => w.count));
  const bw = (W - L - R) / weeks.length;
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, Math.round(max / 2), max];
  return (
    <div className="chart chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} style={{ stroke: 'var(--border)' }} />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end">{t}</text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const x = L + i * bw + bw * 0.16;
          const h = Math.max(0, y(0) - y(w.count));
          const current = i === weeks.length - 1;
          const met = goal ? w.count >= goal : w.count > 0;
          return (
            <g key={w.start} onClick={() => setSel(sel === i ? null : i)} style={{ cursor: 'pointer' }}>
              <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
              {current ? (
                <rect x={x + 0.75} y={y(w.count) + 0.75} width={bw * 0.68 - 1.5} height={Math.max(0, h - 1.5)} rx="3"
                  style={{ fill: 'var(--accent-soft)', stroke: sel === i ? 'var(--text)' : ACC }} strokeWidth="1.5" strokeDasharray="3 2.5" />
              ) : (
                <rect x={x} y={y(w.count)} width={bw * 0.68} height={h} rx="3"
                  style={{ fill: ACC, stroke: sel === i ? 'var(--text)' : 'none' }} opacity={met ? 1 : 0.45} strokeWidth="1.5" />
              )}
              {i % 2 === 1 && (
                <text x={x + bw * 0.34} y={H - 6} textAnchor="middle" style={sel === i ? { fill: 'var(--text)', fontWeight: 600 } : undefined}>
                  {parseDate(w.start).getDate()}/{parseDate(w.start).getMonth() + 1}
                </text>
              )}
            </g>
          );
        })}
        {goal > 0 && <>
          <line x1={L} x2={W - R} y1={y(goal)} y2={y(goal)} style={{ stroke: 'var(--text-2)' }} strokeWidth="1.5" strokeDasharray="5 4" />
          <text x={W - R} y={y(goal) - 5} textAnchor="end" style={{ fill: 'var(--text-2)', fontWeight: 600 }}>{t('objetivo {n}', { n: goal })}</text>
        </>}
      </svg>
      {sel !== null && (
        <div className="tip" style={{
          left: `${Math.min(80, Math.max(20, ((L + sel * bw + bw / 2) / W) * 100))}%`,
          top: `${(Math.min(y(weeks[sel].count), goal ? y(goal) : H) / H) * 100}%`,
        }}>
          <b>{weeks[sel].count}</b> {t(weeks[sel].count === 1 ? 'día' : 'días')} <span className="muted">· {t('semana del {d}', { d: fmtDateShort(weeks[sel].start) })}</span>
        </div>
      )}
    </div>
  );
}

/** Mapa de calor de constancia (columnas = semanas, filas = L..D) */
export function Heatmap({ start, end, dates }) {
  const set = new Set(dates);
  const today = end || todayStr();
  const cols = [];
  let cur = start;
  while (cur <= today) {
    const col = [];
    for (let i = 0; i < 7; i++) { col.push(cur); cur = addDays(cur, 1); }
    cols.push(col);
  }
  const months = cols.map((c, i) => {
    const m = parseDate(c[0]).getMonth();
    const prev = i > 0 ? parseDate(cols[i - 1][0]).getMonth() : null;
    return m !== prev ? MONTHS_SHORT[m] : '';
  });
  return (
    <div>
      <div className="heat-months" style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)` }}>
        {months.map((m, i) => <span key={i} style={{ overflow: 'visible', whiteSpace: 'nowrap', width: 0 }}>{m}</span>)}
      </div>
      <div className="heat" style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)` }}>
        {cols.flat().map((d) => (
          <i key={d} className={d > today ? 'fut' : set.has(d) ? 'on' : ''} title={d} />
        ))}
      </div>
    </div>
  );
}

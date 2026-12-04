import { useState } from 'react';

const COLORS = { Low: 'var(--success)', Medium: 'var(--warning)', High: 'var(--danger)' };

// SVG donut for Low / Medium / High counts. Hover a legend row or a segment to focus it.
export default function DonutChart({ data, size = 180, stroke = 22 }) {
  const [active, setActive] = useState(null);
  const entries = ['High', 'Medium', 'Low'].map((k) => ({ key: k, value: data?.[k] ?? 0 }));
  const total = entries.reduce((s, e) => s + e.value, 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const focus = active ? entries.find((e) => e.key === active) : null;

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Risk distribution">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
          {total > 0 &&
            entries.map((e) => {
              const len = (e.value / total) * c;
              const el = (
                <circle
                  key={e.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={COLORS[e.key]}
                  strokeWidth={active === e.key ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  opacity={active && active !== e.key ? 0.35 : 1}
                  className="donut-seg"
                  onMouseEnter={() => setActive(e.key)}
                  onMouseLeave={() => setActive(null)}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="donut-center">
          <strong>{focus ? focus.value : total}</strong>
          <span>{focus ? `${focus.key} risk` : 'analyses'}</span>
        </div>
      </div>

      <ul className="legend">
        {entries.map((e) => (
          <li
            key={e.key}
            onMouseEnter={() => setActive(e.key)}
            onMouseLeave={() => setActive(null)}
            className={active === e.key ? 'on' : ''}
          >
            <span className="swatch" style={{ background: COLORS[e.key] }} />
            <span className="legend-label">{e.key}</span>
            <span className="legend-value">{e.value}</span>
            <span className="legend-pct">{total ? `${Math.round((e.value / total) * 100)}%` : '0%'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

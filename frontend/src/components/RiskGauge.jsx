import { useEffect, useState } from 'react';
import { clamp } from '../utils/format';

const COLORS = { Low: 'var(--success)', Medium: 'var(--warning)', High: 'var(--danger)' };

// Semi-circle gauge, score 0..100.
export default function RiskGauge({ score, level, size = 260 }) {
  const [shown, setShown] = useState(0);
  const has = typeof score === 'number';

  useEffect(() => {
    const t = setTimeout(() => setShown(has ? clamp(score, 0, 100) : 0), 80);
    return () => clearTimeout(t);
  }, [score, has]);

  const stroke = 20;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const arc = Math.PI * r;
  const color = COLORS[level] || 'var(--primary)';
  const path = `M ${stroke / 2} ${cy} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${cy}`;

  return (
    <div className="gauge" style={{ width: size }}>
      <svg width={size} height={cy + stroke} viewBox={`0 0 ${size} ${cy + stroke}`} role="img" aria-label={has ? `Risk score ${score} of 100` : 'Risk score unavailable'}>
        <path d={path} fill="none" stroke="var(--track)" strokeWidth={stroke} strokeLinecap="round" />
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={arc}
          strokeDashoffset={arc - (shown / 100) * arc}
          className="gauge-arc"
          style={{ filter: `drop-shadow(0 0 8px ${color})` }}
        />
      </svg>
      <div className="gauge-readout">
        <strong>{has ? Math.round(score) : '—'}</strong>
        <span>{has ? 'out of 100' : 'no score returned'}</span>
      </div>
    </div>
  );
}

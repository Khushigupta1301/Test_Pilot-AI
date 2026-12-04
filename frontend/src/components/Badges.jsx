import { normalizeStatus } from '../utils/format';

const LEVEL_TONE = { Low: 'success', Medium: 'warning', High: 'danger' };

export function RiskBadge({ level }) {
  if (!level) return <span className="badge neutral">—</span>;
  return (
    <span className={`badge ${LEVEL_TONE[level]}`}>
      <span className="dot" />
      {level}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return <RiskBadge level={priority} />;
}

export function StatusBadge({ status }) {
  const { label, tone } = normalizeStatus(status);
  return <span className={`badge ${tone}`}>{label}</span>;
}

// Clearly marks things that are local-only, demo or not provided by the backend.
export function Tag({ kind = 'local', children }) {
  return <span className={`tag tag-${kind}`}>{children}</span>;
}

export function KindBadge({ kind }) {
  if (!kind) return null;
  const k = String(kind).toLowerCase();
  const tone = k.startsWith('add') ? 'success' : k.startsWith('del') || k.startsWith('rem') ? 'danger' : k.startsWith('mod') ? 'info' : 'neutral';
  return <span className={`badge small ${tone}`}>{k}</span>;
}

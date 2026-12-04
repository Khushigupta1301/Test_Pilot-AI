export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export function formatNumber(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number(n).toLocaleString();
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// "high" | "HIGH" | "critical" -> "High"; unknown -> null
export function normalizeLevel(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith('high') || s.startsWith('crit') || s === 'severe') return 'High';
  if (s.startsWith('med') || s === 'moderate') return 'Medium';
  if (s.startsWith('low') || s === 'minor') return 'Low';
  return null;
}

// Only used when the backend sends a score but no explicit level.
export function levelFromScore(score) {
  if (score === null || score === undefined) return null;
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

export function normalizeStatus(v) {
  if (!v || typeof v !== 'string') return { label: '—', tone: 'neutral' };
  const s = v.toLowerCase();
  if (['completed', 'complete', 'done', 'success', 'succeeded', 'finished'].includes(s)) {
    return { label: 'Completed', tone: 'success' };
  }
  if (['failed', 'error', 'errored'].includes(s)) return { label: 'Failed', tone: 'danger' };
  if (['running', 'processing', 'pending', 'queued', 'in_progress', 'in progress'].includes(s)) {
    return { label: 'In progress', tone: 'info' };
  }
  return { label: v.charAt(0).toUpperCase() + v.slice(1), tone: 'neutral' };
}

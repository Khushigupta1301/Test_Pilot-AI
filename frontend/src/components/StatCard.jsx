import { useApp } from '../context/AppContext';
import { useCountUp } from '../hooks/useCountUp';
import { formatNumber } from '../utils/format';
import { Skeleton } from './States';

export default function StatCard({ label, value, icon: Icon, tone = 'primary', hint, loading, delay = 0 }) {
  const { prefs } = useApp();
  const animated = useCountUp(typeof value === 'number' ? value : null, { disabled: prefs.reduceMotion });
  const shown = typeof value === 'number' ? animated : value;

  return (
    <div className={`stat-card tone-${tone}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-icon">{Icon && <Icon size={20} />}</div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        {loading ? (
          <Skeleton height={30} width={80} style={{ marginTop: 6 }} />
        ) : (
          <strong className="stat-value">{value === null || value === undefined ? '—' : formatNumber(shown)}</strong>
        )}
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </div>
  );
}

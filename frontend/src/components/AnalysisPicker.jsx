import { useNavigate } from 'react-router-dom';
import { formatDate } from '../utils/format';

// Dropdown that switches which analysis an analysis-scoped page displays.
export default function AnalysisPicker({ basePath, items, currentId, loading }) {
  const navigate = useNavigate();
  if (!items.length) return null;
  return (
    <label className="picker">
      <span>Analysis</span>
      <select
        value={currentId ?? ''}
        disabled={loading}
        onChange={(e) => navigate(`${basePath}/${encodeURIComponent(e.target.value)}`)}
      >
        {items.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name || `Analysis ${a.id}`} · {formatDate(a.createdAt)}
          </option>
        ))}
      </select>
    </label>
  );
}

import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { RiskBadge, StatusBadge } from './Badges';
import { formatDate } from '../utils/format';

// Shared by Dashboard (Recent Analyses) and Analysis History.
export default function AnalysesTable({ items }) {
  return (
    <div className="table-wrap">
      <table className="table stack">
        <thead>
          <tr>
            <th>Project Name</th>
            <th>Analysis Date</th>
            <th>Risk Level</th>
            <th>Status</th>
            <th className="right">Details</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a, i) => (
            <tr key={a.id ?? i}>
              <td data-label="Project Name">
                <div className="cell-main">
                  <strong>{a.name || (a.id ? `Analysis ${a.id}` : 'Untitled analysis')}</strong>
                  {a.id && <small>ID: {a.id}</small>}
                </div>
              </td>
              <td data-label="Analysis Date">{formatDate(a.createdAt)}</td>
              <td data-label="Risk Level">
                <RiskBadge level={a.riskLevel} />
              </td>
              <td data-label="Status">
                <StatusBadge status={a.status} />
              </td>
              <td data-label="Details" className="right">
                {a.id ? (
                  <Link className="btn ghost sm" to={`/results/${encodeURIComponent(a.id)}`}>
                    <Eye size={15} /> View Details
                  </Link>
                ) : (
                  <span className="muted">No ID</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FlaskConical, Search } from 'lucide-react';
import { useSelectedAnalysis } from '../hooks/useSelectedAnalysis';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import AnalysisPicker from '../components/AnalysisPicker';
import NoAnalysisState from '../components/NoAnalysisState';
import Pagination from '../components/Pagination';
import { PriorityBadge } from '../components/Badges';
import { EmptyState, ErrorState, PageLoading } from '../components/States';

const ORDER = { High: 0, Medium: 1, Low: 2 };
const FILTERS = ['All', 'High', 'Medium', 'Low'];

export default function TestRecommendations() {
  const { id: paramId } = useParams();
  const sel = useSelectedAnalysis(paramId);
  const { prefs } = useApp();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const recs = sel.analysis?.recommendations ?? [];

  const counts = useMemo(() => {
    const c = { All: recs.length, High: 0, Medium: 0, Low: 0 };
    recs.forEach((r) => {
      if (r.priority) c[r.priority] += 1;
    });
    return c;
  }, [recs]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recs
      .filter((r) => filter === 'All' || r.priority === filter)
      .filter((r) => !q || [r.testCase, r.reason, r.file, r.action].some((x) => x && String(x).toLowerCase().includes(q)))
      .sort((a, b) => (ORDER[a.priority] ?? 3) - (ORDER[b.priority] ?? 3));
  }, [recs, filter, query]);

  useEffect(() => setPage(1), [filter, query, sel.id]);

  const header = (
    <PageHeader
      title="Test Recommendations"
      subtitle="The tests most likely to catch a regression in this change, highest priority first."
      actions={<AnalysisPicker basePath="/recommendations" items={sel.items} currentId={sel.id} loading={sel.listLoading} />}
    />
  );

  if (sel.loading) return <>{header}<PageLoading label="Loading recommendations…" /></>;
  if (sel.error) return <>{header}<ErrorState error={sel.error} onRetry={sel.reload} /></>;
  if (!sel.analysis) return <>{header}<Card><NoAnalysisState what="test recommendations" /></Card></>;

  const pageRows = rows.slice((page - 1) * prefs.pageSize, page * prefs.pageSize);

  return (
    <>
      {header}
      <Card pad={false}>
        <div className="toolbar">
          <div className="tabs" role="tablist">
            {FILTERS.map((f) => (
              <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
                {f}
                <em>{counts[f]}</em>
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tests, files, reasons…" />
          </label>
        </div>

        {pageRows.length ? (
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Test Case</th>
                  <th>Priority</th>
                  <th>Reason</th>
                  <th>Related File</th>
                  <th>Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => (
                  <tr key={r.id}>
                    <td data-label="Test Case">
                      <strong>{r.testCase}</strong>
                    </td>
                    <td data-label="Priority">
                      <PriorityBadge priority={r.priority} />
                      {r.score !== null && <small className="muted"> Score {r.score}</small>}
                    </td>
                    <td data-label="Reason" className="wrap">{r.reason || <span className="muted">—</span>}</td>
                    <td data-label="Related File">{r.file ? <code>{r.file}</code> : <span className="muted">—</span>}</td>
                    <td data-label="Suggested Action" className="wrap">{r.action || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={FlaskConical} title={recs.length ? 'No tests match your filters' : 'No tests recommended'}>
            {recs.length ? 'Clear the search or choose a different priority.' : 'The backend returned no test recommendations for this analysis.'}
          </EmptyState>
        )}
        <Pagination page={page} pageSize={prefs.pageSize} total={rows.length} onPage={setPage} />
      </Card>
    </>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, RefreshCw, Search } from 'lucide-react';
import { getAnalyses } from '../api';
import { useApp } from '../context/AppContext';
import { useAsync } from '../hooks/useAsync';
import { normalizeAnalysisList } from '../utils/normalize';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import AnalysesTable from '../components/AnalysesTable';
import Pagination from '../components/Pagination';
import { EmptyState, ErrorState, Skeleton } from '../components/States';

const LEVELS = ['All', 'High', 'Medium', 'Low'];

export default function AnalysisHistory() {
  const { prefs } = useApp();
  const { data, error, loading, reload } = useAsync(async () => normalizeAnalysisList(await getAnalyses()), []);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('All');
  const [page, setPage] = useState(1);

  const items = data ?? [];
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((a) => level === 'All' || a.riskLevel === level)
      .filter((a) => !q || `${a.name ?? ''} ${a.id ?? ''}`.toLowerCase().includes(q));
  }, [items, query, level]);

  useEffect(() => setPage(1), [query, level]);

  return (
    <>
      <PageHeader
        title="Analysis History"
        subtitle="Every comparison stored by the backend. Open one to see its full results."
        actions={
          <button type="button" className="btn ghost" onClick={reload} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh
          </button>
        }
      />

      <Card pad={false}>
        {error ? (
          <ErrorState error={error} onRetry={reload} title="Couldn't load history" />
        ) : loading ? (
          <div className="skeleton-rows">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} height={46} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={History}
            title="No analyses yet"
            action={
              <Link to="/compare" className="btn primary">
                Compare projects
              </Link>
            }
          >
            Completed comparisons will be listed here.
          </EmptyState>
        ) : (
          <>
            <div className="toolbar">
              <div className="tabs" role="tablist">
                {LEVELS.map((l) => (
                  <button key={l} type="button" role="tab" aria-selected={level === l} className={level === l ? 'active' : ''} onClick={() => setLevel(l)}>
                    {l === 'All' ? 'All risks' : l}
                  </button>
                ))}
              </div>
              <label className="search">
                <Search size={15} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by project name or ID…" />
              </label>
            </div>
            {rows.length ? (
              <AnalysesTable items={rows.slice((page - 1) * prefs.pageSize, page * prefs.pageSize)} />
            ) : (
              <EmptyState icon={Search} title="No analyses match">
                Try a different search term or risk level.
              </EmptyState>
            )}
            <Pagination page={page} pageSize={prefs.pageSize} total={rows.length} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}

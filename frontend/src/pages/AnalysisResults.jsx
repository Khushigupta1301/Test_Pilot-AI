import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, FileMinus2, FilePenLine, FilePlus2, Files, FlaskConical, GitCompare, Minus, Plus, Search, ShieldAlert } from 'lucide-react';
import { useSelectedAnalysis } from '../hooks/useSelectedAnalysis';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import RiskGauge from '../components/RiskGauge';
import AnalysisPicker from '../components/AnalysisPicker';
import { KindBadge, RiskBadge, StatusBadge } from '../components/Badges';
import { EmptyState, ErrorState, PageLoading } from '../components/States';
import { formatDate, formatNumber } from '../utils/format';

const TABS = [
  { key: 'changed', label: 'Changed' },
  { key: 'added', label: 'Added' },
  { key: 'modified', label: 'Modified' },
  { key: 'deleted', label: 'Deleted' },
];

export default function AnalysisResults() {
  const { id: paramId } = useParams();
  const sel = useSelectedAnalysis(paramId);
  const [tab, setTab] = useState('changed');
  const [query, setQuery] = useState('');

  const a = sel.analysis;
  const files = useMemo(() => {
    const list = a?.files?.[tab] ?? [];
    const q = query.trim().toLowerCase();
    return q ? list.filter((f) => f.path.toLowerCase().includes(q)) : list;
  }, [a, tab, query]);

  if (sel.loading) return <PageLoading label="Loading analysis…" />;
  if (sel.error) return <ErrorState error={sel.error} onRetry={sel.reload} title="Couldn't load this analysis" />;
  if (!a) {
    return (
      <>
        <PageHeader title="Analysis Results" />
        <Card>
          <EmptyState
            icon={GitCompare}
            title="No analysis selected"
            action={
              <Link to="/compare" className="btn primary">
                Compare projects
              </Link>
            }
          >
            Run a comparison, or open one from Analysis History.
          </EmptyState>
        </Card>
      </>
    );
  }

  const c = a.counts;
  const idPath = sel.id ? `/${encodeURIComponent(sel.id)}` : '';
  const countersOnly = TABS.every((t) => (a.files[t.key] ?? []).length === 0) && c.changed;

  return (
    <>
      <PageHeader
        title={a.name || 'Analysis Results'}
        subtitle={
          <span className="meta-line">
            {formatDate(a.createdAt)} <StatusBadge status={a.status} /> <RiskBadge level={a.riskLevel} />
          </span>
        }
        actions={
          <>
            <AnalysisPicker basePath="/results" items={sel.items} currentId={sel.id} loading={sel.listLoading} />
            <Link to={`/risk${idPath}`} className="btn ghost">
              <ShieldAlert size={16} /> Risk Analysis
            </Link>
            <Link to={`/recommendations${idPath}`} className="btn ghost">
              <FlaskConical size={16} /> Tests
            </Link>
            <Link to={`/reports${idPath}`} className="btn primary">
              <Download size={16} /> Report
            </Link>
          </>
        }
      />

      <div className="grid stats six">
        <StatCard label="Changed Files" value={c.changed} icon={Files} loading={false} delay={0} />
        <StatCard label="Added Files" value={c.added} icon={FilePlus2} tone="success" delay={50} />
        <StatCard label="Deleted Files" value={c.deleted} icon={FileMinus2} tone="danger" delay={100} />
        <StatCard label="Modified Files" value={c.modified} icon={FilePenLine} tone="info" delay={150} />
        <StatCard label="Lines Added" value={c.linesAdded} icon={Plus} tone="success" delay={200} />
        <StatCard label="Lines Removed" value={c.linesRemoved} icon={Minus} tone="danger" delay={250} />
      </div>

      <div className="grid results-main mt">
        <Card title="Risk Score" subtitle="Overall risk of this change set">
          <div className="gauge-card">
            <RiskGauge score={a.riskScore} level={a.riskLevel} />
            <div className="gauge-level">
              <span>Risk Level</span>
              <RiskBadge level={a.riskLevel} />
              <small>Low · Medium · High</small>
            </div>
          </div>
        </Card>

        <Card title="Changed Files" subtitle="Browse what was added, modified or deleted" pad={false}>
          <div className="toolbar">
            <div className="tabs" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.key}
                  className={tab === t.key ? 'active' : ''}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                  <em>{formatNumber(c[t.key] ?? a.files[t.key]?.length ?? 0)}</em>
                </button>
              ))}
            </div>
            <label className="search">
              <Search size={15} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by path…" />
            </label>
          </div>

          {files.length ? (
            <ul className="file-list">
              {files.map((f, i) => (
                <li key={`${f.path}-${i}`}>
                  <code title={f.path}>{f.path}</code>
                  <KindBadge kind={tab === 'changed' ? f.kind : tab} />
                  {(f.linesAdded !== null || f.linesRemoved !== null) && (
                    <span className="diffstat">
                      {f.linesAdded !== null && <b className="plus">+{f.linesAdded}</b>}
                      {f.linesRemoved !== null && <b className="minus">−{f.linesRemoved}</b>}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Files} title={query ? 'No matching files' : `No ${tab} files listed`}>
              {countersOnly
                ? 'The backend returned file counts but not the individual file paths.'
                : query
                  ? 'Try a different search term.'
                  : 'Nothing to show in this category.'}
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}

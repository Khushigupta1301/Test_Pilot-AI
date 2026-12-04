import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, Files, GitCompare, Layers, RefreshCw, ShieldAlert } from 'lucide-react';
import { getDashboard } from '../api';
import { useAsync } from '../hooks/useAsync';
import { normalizeDashboard } from '../utils/normalize';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import AnalysesTable from '../components/AnalysesTable';
import DonutChart from '../components/DonutChart';
import { EmptyState, ErrorState, Skeleton } from '../components/States';

export default function Dashboard() {
  const { data, error, loading, reload } = useAsync(async () => normalizeDashboard(await getDashboard()), []);

  const totals = data?.totals;
  const recent = data?.recent ?? [];
  const noData = data && totals && Object.values(totals).every((v) => v === null) && recent.length === 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="A live overview of every project comparison your team has analyzed."
        actions={
          <button type="button" className="btn ghost" onClick={reload} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh
          </button>
        }
      />

      {error ? (
        <Card>
          <ErrorState error={error} onRetry={reload} title="Couldn't load the dashboard" />
        </Card>
      ) : (
        <>
          <div className="grid stats">
            <StatCard label="Total Analyses" value={totals?.analyses} icon={Layers} loading={loading} delay={0} />
            <StatCard label="High-Risk Changes" value={totals?.highRisk} icon={ShieldAlert} tone="danger" loading={loading} delay={60} />
            <StatCard label="Files Analyzed" value={totals?.files} icon={Files} tone="info" loading={loading} delay={120} />
            <StatCard label="Tests Recommended" value={totals?.tests} icon={FlaskConical} tone="success" loading={loading} delay={180} />
          </div>

          {noData ? (
            <Card className="mt">
              <EmptyState
                icon={GitCompare}
                title="No analyses yet"
                action={
                  <Link to="/compare" className="btn primary">
                    Compare your first projects <ArrowRight size={16} />
                  </Link>
                }
              >
                Upload an original and a modified project ZIP to get a risk score, suspicious code locations and recommended tests.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid dash-main mt">
              <Card
                title="Recent Analyses"
                subtitle="Latest comparisons returned by the backend"
                pad={false}
                actions={
                  <Link to="/history" className="link-arrow">
                    View all <ArrowRight size={14} />
                  </Link>
                }
              >
                {loading ? (
                  <div className="skeleton-rows">
                    {[0, 1, 2, 3].map((i) => (
                      <Skeleton key={i} height={44} />
                    ))}
                  </div>
                ) : recent.length ? (
                  <AnalysesTable items={recent.slice(0, 8)} />
                ) : (
                  <EmptyState title="No recent analyses">The dashboard response didn't include any recent analyses.</EmptyState>
                )}
              </Card>

              <Card title="Risk Distribution" subtitle={data?.distributionDerived ? 'Based on the recent analyses shown' : 'Across all analyses'}>
                {loading ? (
                  <Skeleton height={190} />
                ) : data?.distribution ? (
                  <DonutChart data={data.distribution} />
                ) : (
                  <EmptyState title="No distribution data">The backend didn't return risk levels to chart.</EmptyState>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </>
  );
}

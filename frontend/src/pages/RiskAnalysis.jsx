import { useParams } from 'react-router-dom';
import { Code2, FileWarning, ShieldAlert } from 'lucide-react';
import { useSelectedAnalysis } from '../hooks/useSelectedAnalysis';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import RiskGauge from '../components/RiskGauge';
import BarList from '../components/BarList';
import AnalysisPicker from '../components/AnalysisPicker';
import NoAnalysisState from '../components/NoAnalysisState';
import { RiskBadge } from '../components/Badges';
import { EmptyState, ErrorState, PageLoading } from '../components/States';

export default function RiskAnalysis() {
  const { id: paramId } = useParams();
  const sel = useSelectedAnalysis(paramId);
  const a = sel.analysis;

  const header = (
    <PageHeader
      title="Risk Analysis"
      subtitle="Why this change set is risky, and where the bugs are most likely to hide."
      actions={<AnalysisPicker basePath="/risk" items={sel.items} currentId={sel.id} loading={sel.listLoading} />}
    />
  );

  if (sel.loading) return <>{header}<PageLoading label="Loading risk analysis…" /></>;
  if (sel.error) return <>{header}<ErrorState error={sel.error} onRetry={sel.reload} /></>;
  if (!a) return <>{header}<Card><NoAnalysisState what="risk analysis" /></Card></>;

  const factorItems = a.riskFactors.map((f) => ({ label: f.name, value: f.score, description: f.description }));
  const fileBars = a.affectedFiles.filter((f) => f.riskScore !== null).map((f) => ({ label: f.path, value: f.riskScore }));

  return (
    <>
      {header}

      <div className="grid risk-top">
        <Card title="Risk Score" subtitle={a.name || `Analysis ${sel.id}`}>
          <div className="gauge-card">
            <RiskGauge score={a.riskScore} level={a.riskLevel} />
            <div className="gauge-level">
              <span>Risk Level</span>
              <RiskBadge level={a.riskLevel} />
            </div>
          </div>
          <div className="scale">
            <div className="scale-bar">
              <span className="s-low" />
              <span className="s-med" />
              <span className="s-high" />
              {typeof a.riskScore === 'number' && <i style={{ left: `${Math.min(100, Math.max(0, a.riskScore))}%` }} />}
            </div>
            <div className="scale-labels">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>
        </Card>

        <Card title="Risk Factors" subtitle="What is driving the score (bars are relative to the biggest factor)">
          {factorItems.length ? (
            <BarList items={factorItems} formatValue={(v) => Number(v.toFixed(2))} />
          ) : (
            <EmptyState icon={ShieldAlert} title="No risk factors returned">
              The backend didn't include a breakdown for this analysis.
            </EmptyState>
          )}
        </Card>
      </div>

      <div className="grid risk-bottom mt">
        <Card title="Affected Files" subtitle="Files most impacted by the change" pad={false}>
          {a.affectedFiles.length ? (
            <>
              {fileBars.length > 0 && (
                <div className="card-body">
                  <BarList items={fileBars.slice(0, 6)} formatValue={(v) => Number(v.toFixed(1))} />
                </div>
              )}
              <ul className="file-list">
                {a.affectedFiles.map((f, i) => (
                  <li key={`${f.path}-${i}`}>
                    <code title={f.path}>{f.path}</code>
                    {f.risk && <RiskBadge level={f.risk} />}
                    {f.reason && <span className="muted small file-reason">{f.reason}</span>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState icon={FileWarning} title="No affected files listed">
              Nothing was flagged as affected for this analysis.
            </EmptyState>
          )}
        </Card>

        <Card title="Suspicious Code Locations" subtitle="Where to look first when something breaks">
          {a.suspicious.length ? (
            <ul className="suspects">
              {a.suspicious.map((s, i) => (
                <li key={i}>
                  <div className="suspect-head">
                    <Code2 size={16} />
                    <code>
                      {s.file || 'Unknown file'}
                      {s.line !== null && s.line !== '' ? `:${s.line}` : ''}
                    </code>
                    {s.severity && <RiskBadge level={s.severity} />}
                  </div>
                  {s.reason && <p>{s.reason}</p>}
                  {s.snippet && <pre className="code">{s.snippet}</pre>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Code2} title="No suspicious locations">
              The backend didn't flag any specific code locations for this analysis.
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}

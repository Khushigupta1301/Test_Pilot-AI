import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, FileJson, FileSpreadsheet, FileText, Loader2, Share2 } from 'lucide-react';
import { getReportText } from '../api';
import { useSelectedAnalysis } from '../hooks/useSelectedAnalysis';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import AnalysisPicker from '../components/AnalysisPicker';
import NoAnalysisState from '../components/NoAnalysisState';
import { RiskBadge, Tag } from '../components/Badges';
import { Alert, ErrorState, PageLoading } from '../components/States';
import { useToast } from '../components/Toast';
import { prettyJson, saveJson, saveText, toCsv } from '../utils/download';
import { formatDate } from '../utils/format';

export default function Reports() {
  const { id: paramId } = useParams();
  const sel = useSelectedAnalysis(paramId);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    setPreview(null);
    setReportError(null);
  }, [sel.id]);

  const a = sel.analysis;

  const header = (
    <PageHeader
      title="Reports"
      subtitle="Download the backend's report or export this analysis for sharing."
      actions={<AnalysisPicker basePath="/reports" items={sel.items} currentId={sel.id} loading={sel.listLoading} />}
    />
  );

  if (sel.loading) return <>{header}<PageLoading label="Loading analysis…" /></>;
  if (sel.error) return <>{header}<ErrorState error={sel.error} onRetry={sel.reload} /></>;
  if (!a) return <>{header}<Card><NoAnalysisState what="reports" /></Card></>;

  const canFetch = sel.id && sel.id !== 'latest';
  const baseName = `testpilot-${String(sel.id ?? 'analysis').replace(/[^\w.-]+/g, '_')}`;

  const downloadReport = async () => {
    setBusy(true);
    setReportError(null);
    try {
      const text = await getReportText(sel.id);
      const pretty = prettyJson(text);
      setPreview(pretty);
      saveText(pretty, `${baseName}-report.json`);
      toast('Report downloaded', 'success');
    } catch (err) {
      setReportError(err);
    } finally {
      setBusy(false);
    }
  };

  const exportResults = () => {
    saveJson(a.raw, `${baseName}-results.json`);
    toast('Analysis results exported', 'success');
  };

  const exportTestsCsv = () => {
    const csv = toCsv(
      ['Test Case', 'Priority', 'Reason', 'Related File', 'Suggested Action'],
      a.recommendations.map((r) => [r.testCase, r.priority, r.reason, r.file, r.action]),
    );
    saveText(csv, `${baseName}-tests.csv`, 'text/csv');
    toast('Test recommendations exported', 'success');
  };

  return (
    <>
      {header}

      <Card className="report-target">
        <div className="report-target-row">
          <div>
            <span className="muted small">Selected analysis</span>
            <h3>{a.name || `Analysis ${sel.id}`}</h3>
            <span className="muted small">{formatDate(a.createdAt)}</span>
          </div>
          <RiskBadge level={a.riskLevel} />
        </div>
      </Card>

      {reportError && (
        <div className="mt">
          <Alert tone="danger" title="Couldn't download the report" onClose={() => setReportError(null)}>
            {reportError.message}
          </Alert>
        </div>
      )}

      <div className="grid report-grid mt">
        <Card className="report-card">
          <div className="report-icon">
            <FileJson size={26} />
          </div>
          <h3>Download Report (JSON)</h3>
          <p>Fetches the full report from <code>GET /api/analyses/{'{id}'}/report</code> and saves it as a JSON file.</p>
          <button type="button" className="btn primary" onClick={downloadReport} disabled={busy || !canFetch}>
            {busy ? <Loader2 size={16} className="spin" /> : <Download size={16} />} {busy ? 'Downloading…' : 'Download Report'}
          </button>
          {!canFetch && <small className="muted">Needs an analysis ID from the backend.</small>}
        </Card>

        <Card className="report-card">
          <div className="report-icon alt">
            <Share2 size={26} />
          </div>
          <h3>Export Analysis Results</h3>
          <p>Saves the analysis exactly as loaded from the backend, or just the recommended tests as a spreadsheet-friendly CSV.</p>
          <div className="btn-row">
            <button type="button" className="btn primary" onClick={exportResults}>
              <FileJson size={16} /> Results (JSON)
            </button>
            <button type="button" className="btn ghost" onClick={exportTestsCsv} disabled={!a.recommendations.length}>
              <FileSpreadsheet size={16} /> Tests (CSV)
            </button>
          </div>
          <small className="muted">Generated in your browser from data already loaded — nothing is re-sent.</small>
        </Card>

        <Card className="report-card unavailable">
          <div className="report-icon muted-icon">
            <FileText size={26} />
          </div>
          <h3>
            PDF / HTML report <Tag kind="unavailable">Not available</Tag>
          </h3>
          <p>The backend only exposes a JSON report today, so formatted PDF and HTML exports are not offered.</p>
          <button type="button" className="btn ghost" disabled>
            Unavailable
          </button>
        </Card>
      </div>

      {preview && (
        <Card title="Report preview" subtitle="Contents of the file you just downloaded" className="mt">
          <pre className="code tall">{preview.length > 12000 ? `${preview.slice(0, 12000)}\n… (truncated in preview — the downloaded file is complete)` : preview}</pre>
        </Card>
      )}
    </>
  );
}

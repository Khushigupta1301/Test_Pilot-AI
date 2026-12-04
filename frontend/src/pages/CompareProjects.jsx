import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, CheckCircle2, GitCompare, Loader2, Server, XCircle } from 'lucide-react';
import { compareProjects } from '../api';
import { API_URL } from '../api/client';
import { useApp } from '../context/AppContext';
import { pick } from '../utils/normalize';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import FileDropzone from '../components/FileDropzone';
import { Alert } from '../components/States';
import { useToast } from '../components/Toast';

function validateZip(file) {
  if (!file) return null;
  if (!/\.zip$/i.test(file.name)) return 'Only .zip files are supported.';
  if (file.size === 0) return 'This file is empty.';
  return null;
}

export default function CompareProjects() {
  const navigate = useNavigate();
  const toast = useToast();
  const { prefs, setSelectedId, setLastCompare, health } = useApp();

  const [original, setOriginal] = useState(null);
  const [modified, setModified] = useState(null);
  const [projectName, setProjectName] = useState('');
  const [phase, setPhase] = useState('idle'); // idle | uploading | analyzing | done | error
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [doneId, setDoneId] = useState(null);
  const controller = useRef(null);

  const originalError = validateZip(original);
  const modifiedError = validateZip(modified);
  const busy = phase === 'uploading' || phase === 'analyzing';
  const canRun = original && modified && !originalError && !modifiedError && !busy;

  const swap = () => {
    setOriginal(modified);
    setModified(original);
  };

  const run = async () => {
    setError(null);
    setDoneId(null);
    setProgress(0);
    setPhase('uploading');
    controller.current = new AbortController();
    try {
      const result = await compareProjects(original, modified, projectName.trim() || 'Uploaded Java Project', {
        signal: controller.current.signal,
        onProgress: setProgress,
        onUploadDone: () => setPhase('analyzing'),
      });
      const id = pick(result, ['analysis_id', 'id', 'analysis.id', 'result.analysis_id']);
      setPhase('done');
      toast('Comparison finished', 'success');

      if (id !== undefined && id !== null) {
        setSelectedId(String(id));
        setDoneId(String(id));
        if (prefs.autoOpenResults) navigate(`/results/${encodeURIComponent(id)}`);
      } else {
        // backend returned the result inline with no id — show it from memory
        setLastCompare(result);
        setDoneId('latest');
        if (prefs.autoOpenResults) navigate('/results/latest');
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        setPhase('idle');
        toast('Comparison cancelled', 'info');
        return;
      }
      setError(err);
      setPhase('error');
    }
  };

  const cancel = () => controller.current?.abort();

  return (
    <>
      <PageHeader
        title="Compare Projects"
        subtitle="Upload two versions of a project. TestPilot AI finds what changed, scores the risk and suggests which tests to run."
      />

      <div className="grid compare-grid">
        <Card title="1 · Upload your projects" subtitle="Java project ZIP archives only. Files are sent to your own backend for analysis.">
          <label className="project-name-field">
            Project name
            <input value={projectName} onChange={(event) => setProjectName(event.target.value)} maxLength={120} placeholder="Uploaded Java Project" />
          </label>
          <div className="dz-pair">
            <FileDropzone
              label="Upload Original Project ZIP"
              hint="The known-good / baseline version"
              file={original}
              onFile={setOriginal}
              error={originalError}
              disabled={busy}
            />
            <button type="button" className="swap-btn" onClick={swap} disabled={busy || (!original && !modified)} title="Swap original and modified">
              <ArrowLeftRight size={16} />
            </button>
            <FileDropzone
              label="Upload Modified Project ZIP"
              hint="The new version with your changes"
              file={modified}
              onFile={setModified}
              error={modifiedError}
              disabled={busy}
            />
          </div>

          <div className="status-list" aria-label="File upload status">
            <StatusRow label="Original project" file={original} error={originalError} />
            <StatusRow label="Modified project" file={modified} error={modifiedError} />
          </div>

          {health.status === 'offline' && (
            <Alert tone="warning" title="The backend looks offline">
              The comparison will fail until <code>{API_URL || 'the same origin'}</code> is reachable.
            </Alert>
          )}

          {phase === 'error' && error && (
            <Alert tone="danger" title="Comparison failed" onClose={() => setPhase('idle')}>
              {error.message}
            </Alert>
          )}

          {busy ? (
            <div className="progress-panel" aria-live="polite">
              <div className="progress-head">
                <Loader2 size={18} className="spin" />
                <strong>{phase === 'uploading' ? `Uploading files… ${progress}%` : 'Analyzing changes on the server…'}</strong>
                <button type="button" className="btn ghost sm" onClick={cancel}>
                  Cancel
                </button>
              </div>
              <div className={`progress-track ${phase === 'analyzing' ? 'indeterminate' : ''}`}>
                <div className="progress-fill" style={{ width: phase === 'uploading' ? `${progress}%` : '100%' }} />
              </div>
              <ol className="phase-steps">
                <li className={phase === 'uploading' ? 'now' : 'done'}>Upload</li>
                <li className={phase === 'analyzing' ? 'now' : ''}>Analyze</li>
                <li>Results</li>
              </ol>
              <p className="muted small">The server doesn't report step-by-step progress, so the analysis bar is indeterminate.</p>
            </div>
          ) : (
            <div className="actions-row">
              <button type="button" className="btn primary lg" onClick={run} disabled={!canRun}>
                <GitCompare size={18} /> Compare Projects
              </button>
              {!canRun && <span className="muted small">Add both ZIP files to continue.</span>}
              {phase === 'done' && doneId && !prefs.autoOpenResults && (
                <Link to={`/results/${encodeURIComponent(doneId)}`} className="btn ghost">
                  View results <ArrowRight size={16} />
                </Link>
              )}
            </div>
          )}
        </Card>

        <Card title="How it works" className="how-card">
          <ol className="how-list">
            <li>
              <span>1</span>
              <div>
                <strong>Upload two ZIPs</strong>
                <p>The original project and the modified one.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>Backend compares them</strong>
                <p>Added, deleted and modified files plus line counts are calculated.</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>Review the risk</strong>
                <p>See a risk score, suspicious code locations and recommended tests.</p>
              </div>
            </li>
          </ol>
          <div className="endpoint-note">
            <Server size={16} />
            <span>
              Sends <code>POST /api/analyze/compare</code> to <code>{API_URL || 'the same origin'}</code>
            </span>
          </div>
        </Card>
      </div>
    </>
  );
}

function StatusRow({ label, file, error }) {
  const state = error ? 'error' : file ? 'ready' : 'empty';
  const Icon = state === 'ready' ? CheckCircle2 : state === 'error' ? XCircle : null;
  const text = state === 'ready' ? file.name : state === 'error' ? error : 'No file selected';
  return (
    <div className={`status-row ${state}`}>
      <span className="status-dot">{Icon ? <Icon size={15} /> : <i />}</span>
      <span className="status-label">{label}</span>
      <span className="status-text" title={text}>
        {text}
      </span>
    </div>
  );
}

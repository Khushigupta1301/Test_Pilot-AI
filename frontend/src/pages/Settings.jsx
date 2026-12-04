import { Check, Palette, RefreshCw, RotateCcw, Server, SlidersHorizontal } from 'lucide-react';
import { API_URL } from '../api/client';
import { THEMES, useApp } from '../context/AppContext';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import { Tag } from '../components/Badges';
import { formatDate } from '../utils/format';
import { useToast } from '../components/Toast';

const STATUS_LABEL = { online: 'Online', offline: 'Offline', checking: 'Checking…' };

export default function Settings() {
  const { theme, setTheme, prefs, updatePref, resetPrefs, health, checkHealth, setSelectedId } = useApp();
  const toast = useToast();
  const healthEntries = health.data && typeof health.data === 'object' ? Object.entries(health.data) : [];

  return (
    <>
      <PageHeader title="Settings" subtitle="Personalize the interface and check the connection to your backend." />

      <div className="grid settings-grid">
        <Card title="Theme" subtitle="Applies instantly" actions={<Tag kind="local">Saved in this browser</Tag>}>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button key={t.id} type="button" className={`theme-card ${theme === t.id ? 'active' : ''}`} onClick={() => setTheme(t.id)}>
                <span className="theme-swatch">
                  {t.swatch.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <strong>{t.label}</strong>
                <small>{t.description}</small>
                {theme === t.id && (
                  <span className="theme-check">
                    <Check size={14} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </Card>

        <Card
          title="API Status"
          subtitle="Result of GET /api/health"
          actions={
            <button type="button" className="btn ghost sm" onClick={checkHealth} disabled={health.status === 'checking'}>
              <RefreshCw size={15} className={health.status === 'checking' ? 'spin' : ''} /> Recheck
            </button>
          }
        >
          <div className={`api-status ${health.status}`}>
            <span className="pulse" />
            <div>
              <strong>{STATUS_LABEL[health.status]}</strong>
              <small>
                {health.checkedAt ? `Last checked ${formatDate(health.checkedAt)}` : 'Waiting for first check…'}
                {health.latencyMs !== null && ` · ${health.latencyMs} ms`}
              </small>
            </div>
            <Server size={22} />
          </div>

          <dl className="kv">
            <div>
              <dt>Backend URL</dt>
              <dd>
                <code>{API_URL || 'Same origin (Vite proxy / FastAPI)'}</code>
              </dd>
            </div>
            {healthEntries.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{typeof v === 'object' ? <code>{JSON.stringify(v)}</code> : String(v)}</dd>
              </div>
            ))}
          </dl>

          {health.error && <p className="error-text">{health.error.message}</p>}
          <p className="muted small">
            Change the URL with <code>VITE_API_URL</code> in your <code>.env</code> file, then restart the dev server.
          </p>
        </Card>

        <Card title="Project Preferences" subtitle="How the app behaves for you" actions={<Tag kind="local">Saved in this browser</Tag>} className="span-2">
          <div className="pref-list">
            <label className="pref">
              <div>
                <strong>Open results automatically</strong>
                <small>Jump to Analysis Results as soon as a comparison finishes.</small>
              </div>
              <input type="checkbox" className="switch" checked={prefs.autoOpenResults} onChange={(e) => updatePref('autoOpenResults', e.target.checked)} />
            </label>

            <label className="pref">
              <div>
                <strong>Rows per page</strong>
                <small>Used by History and Test Recommendations tables.</small>
              </div>
              <select value={prefs.pageSize} onChange={(e) => updatePref('pageSize', Number(e.target.value))}>
                {[5, 10, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            <label className="pref">
              <div>
                <strong>API health check</strong>
                <small>How often to ping the backend in the background.</small>
              </div>
              <select value={prefs.healthInterval} onChange={(e) => updatePref('healthInterval', Number(e.target.value))}>
                <option value={15}>Every 15 s</option>
                <option value={30}>Every 30 s</option>
                <option value={60}>Every minute</option>
                <option value={0}>Off</option>
              </select>
            </label>

            <label className="pref">
              <div>
                <strong>Reduce motion</strong>
                <small>Turns off count-up numbers and decorative animations.</small>
              </div>
              <input type="checkbox" className="switch" checked={prefs.reduceMotion} onChange={(e) => updatePref('reduceMotion', e.target.checked)} />
            </label>
          </div>

          <div className="btn-row end">
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                resetPrefs();
                setSelectedId(null);
                toast('Preferences reset', 'info');
              }}
            >
              <RotateCcw size={15} /> Reset preferences
            </button>
          </div>
          <p className="muted small icon-note">
            <SlidersHorizontal size={14} /> <Palette size={14} /> Theme and preferences are stored only in this browser — they are not saved to the backend.
          </p>
        </Card>
      </div>
    </>
  );
}

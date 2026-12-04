import React, { useMemo, useState } from 'react';
import { AlertCircle, Bug, CheckCircle2, CircleHelp, Search, TestTube2 } from 'lucide-react';
import './analysisViews.css';

function Badge({ children, tone = 'neutral' }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

function EmptyState({ icon: Icon, title, children }) {
  return <div className="analysis-empty">
    <span><Icon size={20}/></span>
    <b>{title}</b>
    <p>{children}</p>
  </div>;
}

function TestSelectionPurpose() {
  return <section className="analysis-purpose selection-purpose">
    <div className="purpose-icon"><TestTube2 size={21}/></div>
    <div className="purpose-copy">
      <span className="purpose-kicker">BEFORE TEST EXECUTION · TEST PLANNING</span>
      <h2>Choose what to run first</h2>
      <p>Use this ranked plan to focus a regression run after code changes. When evidence is available, priority considers changed-code coverage, past failures, and run time.</p>
      <div className="purpose-criteria"><span>Changed-code coverage</span><span>Past failures</span><span>Run time</span></div>
    </div>
    <div className="purpose-output"><b>Output</b><span>An ordered test plan—not a test result or a suspected bug location.</span></div>
  </section>;
}

export function TestSelectionView({ result }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const tests = result?.tests || [];
  const filteredTests = useMemo(() => tests.filter(test => {
    const matchesQuery = test.test_name.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || test.outcome === statusFilter;
    return matchesQuery && matchesStatus;
  }), [tests, query, statusFilter]);
  const summary = result?.summary;
  const notRun = summary?.tests_not_run ?? tests.filter(test => test.outcome === 'NOT_RUN').length;
  const isDemo = result?.analysis_mode !== 'uploaded_java_zip_comparison';
  const coverageValue = isDemo ? 'Illustrative' : summary?.coverage_available ? 'Available' : 'None';
  const coverageMode = isDemo ? 'sample coverage inputs' : summary?.coverage_available ? 'Coverage-aware ranking' : 'Conservative fallback';

  if (!result) {
    return <div className="analysis-view test-selection-view">
      <TestSelectionPurpose/>
      <EmptyState icon={TestTube2} title="No test plan yet">
        Compare Java ZIP snapshots or run the labeled demo to generate test recommendations.
      </EmptyState>
    </div>;
  }
  if (tests.length === 0) {
    return <div className="analysis-view test-selection-view">
      <TestSelectionPurpose/>
      <EmptyState icon={TestTube2} title="No Java tests found">
        This comparison did not find test source files in the target ZIP.
      </EmptyState>
    </div>;
  }

  return <div className="analysis-view test-selection-view">
    <TestSelectionPurpose/>
    <div className="analysis-summary-grid">
      <div className="analysis-stat"><span>RECOMMENDED</span><strong>{summary?.tests_recommended ?? tests.length}</strong><small>tests in this plan</small></div>
      <div className="analysis-stat"><span>NOT RUN</span><strong>{notRun}</strong><small>execution is not connected</small></div>
      <div className="analysis-stat"><span>COVERAGE</span><strong>{coverageValue}</strong><small>{coverageMode}</small></div>
    </div>
    <div className="card analysis-table-card">
      <div className="analysis-table-head">
        <div><h2>Recommended test order</h2><p>{result.analysis_mode === 'uploaded_java_zip_comparison' ? 'Tests discovered in your ZIP; none were executed.' : 'Illustrative demo results, not repository test outcomes.'}</p></div>
        <Badge tone={result.analysis_mode === 'uploaded_java_zip_comparison' ? 'blue' : 'orange'}>{result.analysis_mode === 'uploaded_java_zip_comparison' ? 'ZIP ANALYSIS' : 'DEMO DATA'}</Badge>
      </div>
      <div className="test-filters">
        <label className="test-search"><Search size={14}/><input aria-label="Search tests" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a test"/></label>
        <div className="test-filter-buttons" aria-label="Filter tests by outcome">
          {['ALL', 'PASS', 'FAIL', 'NOT_RUN'].map(status => <button key={status} className={statusFilter === status ? 'active' : ''}
            onClick={() => setStatusFilter(status)}>{status === 'NOT_RUN' ? 'Not run' : status === 'ALL' ? 'All' : status}</button>)}
        </div>
      </div>
      <div className="analysis-table-wrap">
        <table className="analysis-data-table">
          <thead><tr><th>ORDER</th><th>TEST</th><th>CHANGED-CODE COVERAGE</th><th>PAST FAILURES</th><th>TIME</th><th>PRIORITY</th><th>STATUS</th></tr></thead>
          <tbody>{filteredTests.map(test => {
            const score = Math.max(0, Math.min(1, Number(test.priority_score || 0)));
            const order = tests.indexOf(test) + 1;
            return <tr key={test.test_name}>
              <td><span className="test-order">{String(order).padStart(2, '0')}</span></td>
              <td className="test-name-cell">{test.test_name}</td>
              <td>{Math.round((test.changed_code_coverage || 0) * 100)}%</td>
              <td>{test.historical_failures ?? '—'}</td>
              <td>{test.duration_seconds ?? '—'}s</td>
              <td><div className="priority-cell"><span>{score.toFixed(3)}</span><i><b style={{ width: `${score * 100}%` }}/></i></div></td>
              <td><Badge tone={test.outcome === 'PASS' ? 'green' : test.outcome === 'FAIL' ? 'red' : 'neutral'}>{test.outcome || 'NOT RUN'}</Badge></td>
            </tr>;
          })}</tbody>
        </table>
        {filteredTests.length === 0 && <p className="analysis-no-results">No tests match this search and outcome filter.</p>}
      </div>
      <div className="analysis-footnote"><CircleHelp size={14}/><span>{isDemo
        ? 'All demo outcomes, history, and coverage values are illustrative and are not measurements from your repository.'
        : 'ZIP comparisons identify test files and rank conservatively. They do not execute tests or measure coverage.'}</span></div>
    </div>
  </div>;
}

function signalLabel(score) {
  if (score >= 0.67) return { text: 'Strong signal', tone: 'red' };
  if (score >= 0.35) return { text: 'Moderate signal', tone: 'orange' };
  return { text: 'Weak signal', tone: 'blue' };
}

function LocalizationPurpose() {
  return <section className="localization-purpose">
    <div className="localization-purpose-heading">
      <div className="localization-purpose-icon"><Bug size={21}/></div>
      <div>
        <span className="purpose-kicker">AFTER TEST EXECUTION · FAILURE TRIAGE</span>
        <h2>Investigate where a failure may originate</h2>
        <p>Unlike Test Selection, this view does not choose tests to run. It ranks code locations using which lines were exercised by failing versus passing tests.</p>
      </div>
    </div>
    <div className="localization-steps">
      <div><i>01</i><b>Run tests</b><span>Record real pass and fail outcomes.</span></div>
      <div><i>02</i><b>Collect coverage</b><span>Capture per-test source coverage.</span></div>
      <div><i>03</i><b>Review suspects</b><span>Inspect ranked locations; scores are clues, not proof.</span></div>
    </div>
  </section>;
}

export function BugLocalizationView({ result }) {
  const locations = result?.localization || [];
  const isZipComparison = result?.analysis_mode === 'uploaded_java_zip_comparison';

  if (!result) {
    return <div className="analysis-view bug-localization-view">
      <LocalizationPurpose/>
      <EmptyState icon={Bug} title="No analysis evidence yet">
        Real localization requires passing and failing test runs plus per-test source coverage. A demo can show illustrative candidates only.
      </EmptyState>
    </div>;
  }
  if (locations.length === 0) {
    return <div className="analysis-view bug-localization-view">
      <LocalizationPurpose/>
      <div className="localization-empty-card card">
        <div className="localization-empty-icon"><AlertCircle size={21}/></div>
        <Badge tone={isZipComparison ? 'blue' : 'orange'}>{isZipComparison ? 'WAITING FOR TEST COVERAGE' : 'DEMO FINDINGS ONLY'}</Badge>
        <h2>{isZipComparison ? 'No test evidence to rank yet' : 'This analysis has no suspicious locations'}</h2>
        <p>{isZipComparison
          ? 'The ZIP comparison reads source files but does not execute tests. Ochiai ranking needs real passing and failing test coverage; no code locations are inferred from this source diff.'
          : 'This demo run did not return localization candidates. Use the sample workflow only to explore the interface.'}</p>
        {isZipComparison && <div className="localization-requirements">
          <b>To calculate a real ranking, provide:</b>
          <span><CheckCircle2 size={14}/> Test outcomes for passing and failing runs</span>
          <span><CheckCircle2 size={14}/> Per-test source coverage</span>
        </div>}
      </div>
    </div>;
  }

  return <div className="analysis-view bug-localization-view">
    <LocalizationPurpose/>
    <div className="localization-overview card">
      <div><span className="localization-overline">{isZipComparison ? 'SOURCE ANALYSIS' : 'ILLUSTRATIVE DEMO'}</span>
        <h2>Ranked suspicious locations</h2>
        <p>Ochiai suspiciousness ranks code executed more often by failing tests than passing tests.</p>
      </div>
      <div className="localization-formula"><span>OCHIAI SCORE</span><strong>ef / √((ef + ep) × (ef + nf))</strong></div>
    </div>
    <div className="suspect-list">
      {locations.map(location => {
        const score = Math.max(0, Math.min(1, Number(location.suspiciousness || 0)));
        const signal = signalLabel(score);
        return <article className="suspect-card card" key={`${location.rank}-${location.location}`}>
          <div className="suspect-rank">#{String(location.rank).padStart(2, '0')}</div>
          <div className="suspect-main">
            <div className="suspect-heading"><div><h3>{location.method || 'Unknown method'}</h3><code>{location.location}</code></div><Badge tone={signal.tone}>{signal.text}</Badge></div>
            <div className="suspect-score-row"><span>Suspiciousness</span><strong>{score.toFixed(2)}</strong></div>
            <div className="suspect-score-track"><i style={{ width: `${score * 100}%` }}/></div>
            <div className="evidence-grid">
              <div><b>{location.ef ?? 0}</b><span>Failing tests executed</span></div>
              <div><b>{location.ep ?? 0}</b><span>Passing tests executed</span></div>
              <div><b>{location.nf ?? 0}</b><span>Failing tests not executed</span></div>
            </div>
            {location.evidence && <p className="suspect-evidence">{location.evidence}</p>}
          </div>
        </article>;
      })}
    </div>
    <div className="analysis-footnote"><CircleHelp size={14}/><span>{isZipComparison ? 'Rankings are computed from test coverage evidence and are not proof of a defect.' : 'These are illustrative demo candidates, not findings from your repository.'}</span></div>
  </div>;
}

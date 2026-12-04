import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, Bug, CheckCircle2, ChevronDown, CircleHelp, Clock3, Code2, Download, FileCode2, GitBranch, Layers3, Play, RefreshCw, ShieldCheck, Sparkles, TestTube2, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from 'recharts';
import { BugLocalizationView, TestSelectionView } from './AnalysisViews.jsx';
import AuthScreen from './AuthScreen.jsx';
import CodeAssistant from './CodeAssistant.jsx';
import CodeOptimizer from './CodeOptimizer.jsx';

const API = import.meta.env.VITE_API_URL || '';
const historySeed = [
  {label:'Mon', risk:32, tests:18}, {label:'Tue', risk:45, tests:24}, {label:'Wed', risk:38, tests:16},
  {label:'Thu', risk:62, tests:28}, {label:'Fri', risk:49, tests:22}, {label:'Sat', risk:55, tests:19}, {label:'Sun', risk:42, tests:25}
];

function Badge({children, tone='neutral'}) { return <span className={`badge ${tone}`}>{children}</span>; }
function Metric({icon:Icon, label, value, sub, tone='blue'}) {
  return <div className="metric card"><div className={`metric-icon ${tone}`}><Icon size={18}/></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-sub">{sub}</div></div>;
}
function App({ onSignOut }) {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [projectName, setProjectName] = useState('Sample Java Project');
  const [coverage, setCoverage] = useState(true);
  const [changedLines, setChangedLines] = useState(42);
  const [changedMethods, setChangedMethods] = useState(5);
  const [complexity, setComplexity] = useState(7);
  const [failureRate, setFailureRate] = useState(0.22);
  const [dependencyImpact, setDependencyImpact] = useState(0.45);
  const [apiStatus, setApiStatus] = useState('checking');
  const [baseArchive, setBaseArchive] = useState(null);
  const [targetArchive, setTargetArchive] = useState(null);
  const [activeTab, setActiveTab] = useState('Code changes');
  useEffect(() => {
    let active = true;
    fetch(`${API}/api/auth/me`, { credentials: 'include' })
      .then(response => { if (!response.ok) throw new Error('No active session'); return response.json(); })
      .then(user => { if (active) setAuthUser(user); })
      .catch(() => { if (active) setAuthUser(null); })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!authUser) return;
    fetch(`${API}/api/health`, { credentials: 'include' }).then(r => { if(!r.ok) throw new Error(); return r.json(); })
      .then(() => setApiStatus('online')).catch(() => setApiStatus('offline'));
    fetch(`${API}/api/analyses`, { credentials: 'include' }).then(r=>{ if (!r.ok) throw new Error(); return r.json(); })
      .then(d=>setHistory(d.items || [])).catch(()=>setHistory([]));
  }, [authUser]);
  const signOut = async () => {
    try {
      const response = await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' });
      if (!response.ok) throw new Error('Could not sign out.');
      setAuthUser(null);
      setHistory([]);
      setResult(null);
      setActiveTab('Code changes');
      onSignOut?.();
    } catch (error) {
      alert(error.message || 'Could not sign out.');
    }
  };
  const runAnalysis = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${API}/api/analyze/demo`, {
        method:'POST', credentials: 'include', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({project_name:projectName, changed_lines:Number(changedLines), changed_methods:Number(changedMethods),
          complexity:Number(complexity), historical_failure_rate:Number(failureRate), dependency_impact:Number(dependencyImpact), coverage_available:coverage})
      });
      if (!response.ok) throw new Error('Backend request failed');
      const data = await response.json();
      setResult(data);
      setHistory(prev => [{id:data.analysis_id, project_name:data.project_name, created_at:data.created_at, status:data.status}, ...prev.filter(x=>x.id!==data.analysis_id)].slice(0,10));
    } catch(e) {
      alert('Could not reach the backend. Start FastAPI using the commands in README.md, then try again.');
      setApiStatus('offline');
    } finally { setBusy(false); }
  };
  const compareArchives = async () => {
    if (!baseArchive || !targetArchive) { alert('Please select both the base ZIP and target ZIP snapshots.'); return; }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('base_archive', baseArchive);
      form.append('target_archive', targetArchive);
      form.append('project_name', projectName || 'Uploaded Java Project');
      const response = await fetch(`${API}/api/analyze/compare`, { method: 'POST', credentials: 'include', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Comparison failed');
      setResult(data);
      setHistory(prev => [{id:data.analysis_id, project_name:data.project_name, created_at:data.created_at, status:data.status}, ...prev.filter(x=>x.id!==data.analysis_id)].slice(0,10));
      setActiveTab('Overview');
    } catch (e) {
      alert(e.message || 'Could not compare ZIP files. Check the backend and uploaded Java source archives.');
    } finally { setBusy(false); }
  };
  const downloadReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href=url; a.download=`testpilot-report-${result.analysis_id.slice(0,8)}.json`; a.click(); URL.revokeObjectURL(url);
  };
  const riskPct = result ? Math.round(result.risk.score*100) : 0;
  const tests = result?.tests || [];
  const locations = result?.localization || [];
  const failedCount = result?.summary.tests_failed ?? 0;
  const chartData = useMemo(() => historySeed, []);
  if (authLoading) return <main className="auth-page"><div className="auth-loading">Loading your workspace…</div></main>;
  if (!authUser) return <AuthScreen onAuthenticated={setAuthUser}/>;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Sparkles size={21}/></div><div><div className="brand-name">TestPilot<span> AI</span></div><div className="brand-caption">QUALITY INTELLIGENCE</div></div></div>
      <div className="workspace"><div className="workspace-dot">{authUser.email[0].toUpperCase()}</div><div className="workspace-text"><b>Private workspace</b><small>{authUser.email}</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">WORKSPACE</div>
      {['Overview','Code changes','Test selection','Bug localization','AI Code Assistant','AI Code Optimizer','Analysis history'].map((tab,i)=>{
        const icons=[Activity,FileCode2,TestTube2,Bug,Sparkles,Zap,Clock3]; const Icon=icons[i];
        return <button key={tab} onClick={()=>setActiveTab(tab)} className={`nav-item ${activeTab===tab?'selected':''}`}><Icon size={17}/><span>{tab}</span>{tab==='Bug localization'&&locations.length>0&&<i className="nav-count">{locations.length}</i>}</button>
      })}
      <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={18}/><b>Evidence first</b><p>Predictions are advisory. Always verify with real test results.</p></div><div className="api-line"><span className={`status-dot ${apiStatus}`}></span><span>API {apiStatus==='online'?'connected':apiStatus==='offline'?'offline':'checking'}</span><button title="Check API" onClick={()=>fetch(`${API}/api/health`, { credentials: 'include' }).then(r=>setApiStatus(r.ok?'online':'offline')).catch(()=>setApiStatus('offline'))}><RefreshCw size={13}/></button></div><small className="version">TESTPILOT AI · MVP 0.1.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{activeTab}</b></div><div className="top-actions"><Badge tone="blue"><span className="mini-dot"></span> LOCAL ANALYSIS</Badge><span className="account-email">{authUser.email}</span><button className="sign-out" onClick={signOut}>Sign out</button></div></header>
      <section className="page-content">
        {!['AI Code Assistant','AI Code Optimizer'].includes(activeTab) && <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"></span> SOFTWARE QUALITY, REIMAGINED</div><h1>{activeTab==='Overview'?'Testing intelligence, at a glance':activeTab}</h1><p className="page-subtitle">{activeTab==='Code changes'?'Compare source snapshots and review the exact Java diff.':activeTab==='Test selection'?'Choose which regression tests to run first after a code change.':activeTab==='Bug localization'?'After tests run, use their coverage to find code that may explain failures.':'Review analysis summaries and advisory risk signals.'}</p></div><button className="button primary" onClick={activeTab==='Code changes'?compareArchives:runAnalysis} disabled={busy}><Play size={16} fill="currentColor"/>{busy?(activeTab==='Code changes'?'Comparing…':'Preparing sample…'):activeTab==='Code changes'?'Compare ZIPs':'Run demo sample'}</button></div>
        {activeTab === 'Overview' && <div className="notice"><div className="notice-icon"><CircleHelp size={17}/></div><div><b>{result?.analysis_mode==='uploaded_java_zip_comparison'?'ZIP source comparison':'Demonstration environment'}</b><span>{result?.analysis_mode==='uploaded_java_zip_comparison'?'Source diffs come from your uploaded ZIPs. Tests were not executed and coverage was not collected.':'Sample metrics and test outcomes illustrate the workflow; they are not results from a real repository.'}</span></div><button onClick={()=>setActiveTab('Code changes')}>Compare source <ArrowUpRight size={14}/></button></div>}</>}

        {activeTab==='Code changes' && <>
          <div className="card config-card"><div className="section-title"><div><h2>Compare Java project snapshots</h2><p>Upload a base ZIP and target ZIP to inspect real source changes.</p></div><Badge tone="blue">SOURCE ANALYSIS</Badge></div>
            <div className="form-grid"><label>Project name<input value={projectName} onChange={e=>setProjectName(e.target.value)} maxLength="120"/></label>
              <label>Base snapshot (.zip)<input type="file" accept=".zip,application/zip" onChange={e=>setBaseArchive(e.target.files?.[0] || null)}/>{baseArchive && <small>{baseArchive.name}</small>}</label>
              <label>Target snapshot (.zip)<input type="file" accept=".zip,application/zip" onChange={e=>setTargetArchive(e.target.files?.[0] || null)}/>{targetArchive && <small>{targetArchive.name}</small>}</label></div>
            <div className="notice"><div className="notice-icon"><ShieldCheck size={16}/></div><div><b>Safe preview only</b><span>ZIP contents are read without extraction. Uploaded code is not executed; tests and coverage remain unverified until an isolated test runner is connected.</span></div></div>
            <button className="button primary" onClick={compareArchives} disabled={busy}><Play size={15}/>{busy?'Comparing…':'Compare uploaded snapshots'}</button>
          </div>
        </>}
        {activeTab==='Overview' && result?.analysis_mode!=='uploaded_java_zip_comparison' && <div className="card config-card"><div className="section-title"><div><h2>Demo risk configuration</h2><p>Adjust synthetic inputs to demonstrate the risk baseline.</p></div><Badge>DEMO INPUTS</Badge></div><div className="form-grid">
          <label>Project name<input value={projectName} onChange={e=>setProjectName(e.target.value)} maxLength="120"/></label>
          <label>Changed lines<input type="number" min="0" value={changedLines} onChange={e=>setChangedLines(e.target.value)}/></label>
          <label>Changed methods<input type="number" min="0" value={changedMethods} onChange={e=>setChangedMethods(e.target.value)}/></label>
          <label>Complexity score<input type="number" min="0" value={complexity} onChange={e=>setComplexity(e.target.value)}/></label>
          <label>Historical failure rate <span>{Math.round(failureRate*100)}%</span><input type="range" min="0" max="1" step=".01" value={failureRate} onChange={e=>setFailureRate(e.target.value)}/></label>
          <label>Dependency impact <span>{Math.round(dependencyImpact*100)}%</span><input type="range" min="0" max="1" step=".01" value={dependencyImpact} onChange={e=>setDependencyImpact(e.target.value)}/></label>
        </div><label className="check-row"><input type="checkbox" checked={coverage} onChange={e=>setCoverage(e.target.checked)}/> Coverage data available <small>Turn off to demonstrate conservative full-suite fallback.</small></label><button className="button primary" onClick={runAnalysis} disabled={busy}><Play size={15}/>{busy?'Running…':'Run with these inputs'}</button></div>}

        {activeTab==='AI Code Assistant' ? <CodeAssistant detectedErrors={result?.localization || []}/> : activeTab==='AI Code Optimizer' ? <CodeOptimizer/> : activeTab==='Analysis history' ? <div className="card table-card"><div className="section-title"><div><h2>Recent analysis runs</h2><p>Private to your account.</p></div></div>{history.length===0?<div className="empty-state">No saved runs yet. Compare Java ZIP snapshots or try the clearly labeled demo.</div>:<div className="table-wrap"><table><thead><tr><th>PROJECT</th><th>RUN ID</th><th>CREATED</th><th>STATUS</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td><b>{h.project_name}</b></td><td className="mono">{h.id?.slice(0,8)}…</td><td>{h.created_at?new Date(h.created_at).toLocaleString(): '—'}</td><td><Badge tone="green">{h.status}</Badge></td></tr>)}</tbody></table></div>}</div> : activeTab==='Overview' ?
        <>
        <div className="metrics-grid">
          <Metric icon={AlertTriangle} label="CHANGE RISK" value={result?`${riskPct}%`:'—'} sub={result?`${result.risk.band} risk · ${result.risk.model.includes('RandomForest')?'ML baseline':'Fallback score'}`:'Run analysis to estimate'} tone="orange"/>
          <Metric icon={TestTube2} label="TESTS PRIORITIZED" value={result?result.summary.tests_recommended:'—'} sub={result?result.summary.test_selection_mode:'Awaiting analysis'} tone="blue"/>
          <Metric icon={Bug} label="FAILING TESTS" value={result?failedCount:'—'} sub={result?(result.summary.tests_not_run>0?'Tests not executed':failedCount?'Review suspicious locations':'No demo failures detected'):'Awaiting execution'} tone="red"/>
          <Metric icon={Zap} label="CODE CHANGED" value={result?`${result.risk.features.changed_lines} lines`:'—'} sub={result?`${result.risk.features.changed_methods} methods · ${result.analysis_mode==='uploaded_java_zip_comparison'?'ZIP diff':'demo input'}`:'Awaiting repository analysis'} tone="purple"/>
        </div>
        <div className="content-grid">
          <div className="card chart-card"><div className="section-title"><div><h2>Risk signal overview</h2><p>Illustrative 7-point trend · not measured repository history</p></div><Badge tone="blue">TREND</Badge></div><div className="chart-legend"><span><i className="legend-dot blue-dot"></i> Risk signal</span><span><i className="legend-dot purple-dot"></i> Test volume</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:12,right:8,left:-22,bottom:0}}><defs><linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7186ff" stopOpacity={0.22}/><stop offset="95%" stopColor="#7186ff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#242b3d"/><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{fill:'#818ba4',fontSize:11}}/><YAxis tickLine={false} axisLine={false} tick={{fill:'#818ba4',fontSize:11}}/><Tooltip contentStyle={{background:'#151b2b',border:'1px solid #303951',borderRadius:10,color:'#eef2ff'}}/><Area type="monotone" dataKey="risk" name="Risk signal" stroke="#8090ff" strokeWidth={2.5} fill="url(#riskFill)"/><Area type="monotone" dataKey="tests" name="Test volume" stroke="#c08aff" strokeWidth={2} fill="transparent"/></AreaChart></ResponsiveContainer></div><div className="chart-foot"><span><span className="status-dot online"></span> {result?'Latest analysis saved':'Ready for analysis'}</span><span>Illustrative data</span></div></div>
          <div className="card risk-card"><div className="section-title"><div><h2>Change risk assessment</h2><p>Model output is advisory</p></div><div className="risk-icon"><ShieldCheck size={18}/></div></div><div className="risk-meter-wrap"><div className="risk-meter" style={{'--risk':`${riskPct}%`}}><div className="meter-center"><strong>{result?riskPct:'—'}{result&&<small>%</small>}</strong><span>RISK SCORE</span></div></div></div><div className="risk-band"><span>Risk band</span><Badge tone={result?(result.risk.band==='High'?'red':result.risk.band==='Medium'?'orange':'green'):'neutral'}>{result?result.risk.band:'Not run'}</Badge></div><div className="risk-separator"></div><div className="signals-title">SIGNALS CONSIDERED</div>{[{name:'Change size',val:result?Math.min(100,Math.round(result.risk.features.changed_lines/1.2)):0},{name:'Historical failures',val:result?Math.round(result.risk.features.historical_failure_rate*100):0},{name:'Dependency impact',val:result?Math.round(result.risk.features.dependency_impact*100):0}].map(s=><div className="signal" key={s.name}><div><span>{s.name}</span><b>{result?`${s.val}%`:'—'}</b></div><div className="signal-track"><i style={{width:`${s.val}%`}}/></div></div>)}</div>
        </div>
        {result?.changed_files?.length > 0 && <div className="card table-card" style={{marginBottom:15}}>
          <div className="section-title"><div><h2>Changed Java files</h2><p>Computed from the uploaded base and target ZIP snapshots.</p></div><Badge tone="blue">{result.changed_files.length} FILES</Badge></div>
          <div className="table-wrap"><table><thead><tr><th>FILE</th><th>CHANGE</th><th>ADDED</th><th>DELETED</th><th>METHODS (HEURISTIC)</th></tr></thead><tbody>{result.changed_files.map(file=><tr key={file.file}><td className="mono">{file.file}</td><td><Badge>{file.change_type}</Badge></td><td>{file.added_lines}</td><td>{file.deleted_lines}</td><td>{file.methods?.join(', ') || 'Not detected'}</td></tr>)}</tbody></table></div>
          <details style={{marginTop:14}}><summary style={{cursor:'pointer',fontSize:11,color:'#aab5ff'}}>View source diff preview</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:360,overflow:'auto',fontSize:10,lineHeight:1.5,color:'#cbd3e8',background:'#0b101b',padding:14,borderRadius:8,marginTop:10}}>{result.diff_preview || 'No textual diff.'}</pre></details>
        </div>}
        <div className="lower-grid">
          <div className="card tests-card"><div className="section-title"><div><h2>Prioritized regression tests</h2><p>{result?.summary?.coverage_available ? 'Ranked by coverage, history and duration' : 'Conservative fallback: coverage unavailable'}</p></div><button className="text-button" onClick={()=>setActiveTab('Test selection')}>View details <ArrowUpRight size={14}/></button></div>{tests.length===0?<div className="empty-state"><TestTube2 size={25}/><b>No analysis yet</b><span>Run the demo to view a prioritized test plan.</span></div>:<div className="test-list">{tests.slice(0,4).map((t,i)=><div className="test-row" key={t.test_name}><div className={`test-number ${i===0?'top':''}`}>{String(i+1).padStart(2,'0')}</div><div className="test-info"><b>{t.test_name}</b><span><Code2 size={12}/> {Math.round((t.changed_code_coverage||0)*100)}% changed-code coverage <span className="middot">·</span> {t.duration_seconds}s</span></div><div className="test-end"><Badge tone={t.outcome==='FAIL'?'red':t.outcome==='PASS'?'green':'neutral'}>{t.outcome}</Badge><small>Score {t.priority_score}</small></div></div>)}</div>}</div>
          <div className="card localization-card"><div className="section-title"><div><h2>Suspicious locations</h2><p>Ochiai spectrum-based ranking</p></div><div className="bug-icon"><Bug size={17}/></div></div>{locations.length===0?<div className="empty-state">{result?.analysis_mode==='uploaded_java_zip_comparison'?'No test coverage was collected. Run tests in an isolated worker to calculate evidence-based suspiciousness.':'Run an analysis to calculate suspiciousness.'}</div>:locations.slice(0,3).map(loc=><div className="location-row" key={loc.location}><div className="location-rank">{loc.rank}</div><div className="location-info"><b>{loc.method}()</b><span>{loc.location}</span><div className="susp-track"><i style={{width:`${loc.suspiciousness*100}%`}}/></div></div><strong className="susp-score">{loc.suspiciousness.toFixed(2)}</strong></div>)}<div className="localization-note"><CircleHelp size={14}/><span>Suspiciousness is evidence for investigation, not proof of the root cause.</span></div></div>
        </div>
        <div className="bottom-row"><div className="card next-card"><div className="next-icon"><Layers3 size={19}/></div><div><b>{result?'Analysis generated':'Ready to inspect your codebase?'}</b><p>{result?result.demo_notice:'Start with the included demo, then connect repository ingestion and real test coverage.'}</p></div><button className="button secondary" onClick={result?downloadReport:runAnalysis}>{result?<><Download size={15}/> Download report</>:<><Play size={15}/> Start demo</>}</button></div></div>
        </> : activeTab==='Test selection' ? <TestSelectionView result={result}/> : activeTab==='Bug localization' ? <BugLocalizationView result={result}/> : null}
        <footer><span>© 2026 TestPilot AI · Academic mini-project prototype</span><span><span className="status-dot online"></span> Evidence-first testing</span></footer>
      </section>
    </main>
  </div>;
}
export default App;

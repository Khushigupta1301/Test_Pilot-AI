import React, { useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, ArrowLeftRight, Bot, Check, Copy, Download, FileCode2, Gauge, RotateCcw, Send, Sparkles, Upload, Zap } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';
const MAX_BYTES = 500_000;
const languageByExt = {py:'Python',java:'Java',js:'JavaScript',jsx:'JavaScript (React)',ts:'TypeScript',tsx:'TypeScript (React)',c:'C',cpp:'C++',h:'C/C++',hpp:'C++',cs:'C#',go:'Go',rs:'Rust',php:'PHP',rb:'Ruby',kt:'Kotlin',swift:'Swift',sql:'SQL'};
const quickPrompts = [
  'Optimize this code while preserving its behavior',
  'Focus on reducing time complexity',
  'Focus on reducing space complexity',
  'Improve readability without changing the algorithm',
  'Is this code already optimal? Explain why'
];

function makeDiff(before, after) {
  const a = before.split('\n'), b = after.split('\n');
  const rows = []; const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i += 1) {
    if (a[i] === b[i]) rows.push({kind:'same', text:a[i] ?? '', line:i+1});
    else {
      if (a[i] !== undefined) rows.push({kind:'removed', text:a[i], line:i+1});
      if (b[i] !== undefined) rows.push({kind:'added', text:b[i], line:i+1});
    }
  }
  return rows;
}

export default function CodeOptimizer() {
  const [file, setFile] = useState(null);
  const [original, setOriginal] = useState('');
  const [optimized, setOptimized] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(quickPrompts[0]);
  const [goal, setGoal] = useState('balanced');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('optimized');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const uploadRef = useRef(null);
  const extension = file?.name.split('.').pop()?.toLowerCase() || '';
  const language = languageByExt[extension] || 'Text';
  const workingCode = optimized || original;
  const diff = useMemo(() => makeDiff(original, optimized || original), [original, optimized]);

  async function loadFile(selected) {
    if (!selected) return;
    if (selected.size > MAX_BYTES) { setError('Choose a source file smaller than 500 KB.'); return; }
    try {
      const source = await selected.text();
      if (!source.trim()) { setError('The selected file is empty.'); return; }
      if (source.length > 100000) { setError('The file must contain no more than 100,000 characters.'); return; }
      setFile(selected); setOriginal(source); setOptimized(''); setMessages([]); setResult(null); setError(''); setTab('optimized');
    } catch { setError('Could not read this file. Please choose a text-based source file.'); }
  }

  async function submit(customPrompt) {
    const prompt = (customPrompt ?? input).trim();
    if (!original) { setError('Upload a source code file first.'); return; }
    if (!prompt || busy) return;
    const next = [...messages, {role:'user', content:prompt}];
    setMessages(next); setInput(''); setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/api/code-optimizer/analyze`, {
        method:'POST', credentials:'include', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({filename:file?.name || 'source.txt', language, code:workingCode, goal, messages, message:prompt})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Optimization request failed.');
      setResult(data);
      setMessages([...next, {role:'assistant', content:data.answer, summary:data.summary || [], validation:data.validation, notice:data.notice, optimizations:data.optimizations || []}]);
      if (typeof data.optimized_code === 'string' && data.optimized_code.trim()) { setOptimized(data.optimized_code); setTab('optimized'); }
    } catch (e) { setError(e.message || 'Could not contact the optimization service.'); }
    finally { setBusy(false); }
  }

  async function copyCode() {
    const source = tab === 'original' ? original : workingCode;
    try { await navigator.clipboard.writeText(source); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setError('Clipboard access is unavailable in this browser.'); }
  }

  function downloadCode() {
    const source = tab === 'original' ? original : workingCode;
    if (!source) return;
    const blob = new Blob([source], {type:'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = (file?.name || 'optimized-code.txt').replace(/(\.[^.]+)?$/, '-optimized$1');
    anchor.click(); URL.revokeObjectURL(url);
  }


  function reset() {
    setOptimized(''); setResult(null); setMessages([]); setError(''); setTab('optimized');
    setInput(quickPrompts[0]);
  }

  const shownCode = tab === 'original' ? original : workingCode;
  const complexity = result ? [
    {label:'Time complexity', before:result.original_time_complexity, after:result.optimized_time_complexity},
    {label:'Space complexity', before:result.original_space_complexity, after:result.optimized_space_complexity}
  ] : [];

  return <div className="optimizer-page">
    <div className="optimizer-heading">
      <div><div className="optimizer-kicker"><Sparkles size={14}/> TESTPILOT AI · PERFORMANCE ENGINEERING</div><h1>AI Code Optimizer</h1><p>Improve algorithmic efficiency and readability while preserving intended behavior.</p></div>
      <span className="optimizer-model"><span/> GEMINI POWERED</span>
    </div>

    <div className="optimizer-layout">
      <section className="optimizer-workspace">
        <div className="optimizer-filebar"><div className="optimizer-file-icon"><FileCode2 size={18}/></div><div className="optimizer-file-meta"><b>{file?.name || 'No source file selected'}</b><small>{file ? `${language} · ${(file.size/1024).toFixed(1)} KB` : 'Upload one source file to begin'}</small></div><button className="optimizer-outline" onClick={()=>uploadRef.current?.click()}><Upload size={14}/>{file?'Change file':'Upload code'}</button><input ref={uploadRef} hidden type="file" accept={Object.keys(languageByExt).map(x=>'.'+x).join(',')} onChange={e=>loadFile(e.target.files?.[0])}/></div>
        <div className="optimizer-controls"><label>Optimization focus<select value={goal} onChange={e=>setGoal(e.target.value)}><option value="balanced">Balanced (recommended)</option><option value="time">Time complexity</option><option value="space">Space complexity</option><option value="readability">Readability and maintainability</option></select></label><button className="optimizer-run" disabled={!file || busy} onClick={()=>submit('Optimize this complete source file. Preserve its behavior and return the full optimized code.')}>{busy?<Activity size={15}/>:<Zap size={15}/>} {busy?'Optimizing…':'Optimize code'}</button></div>
        <div className="optimizer-code-head"><div className="optimizer-tabs"><button className={tab==='original'?'active':''} onClick={()=>setTab('original')}>Original</button><button className={tab==='optimized'?'active':''} onClick={()=>setTab('optimized')}>Optimized {optimized&&<i/>}</button><button className={tab==='diff'?'active':''} onClick={()=>setTab('diff')}><ArrowLeftRight size={13}/> Compare</button></div><div className="optimizer-actions"><button disabled={!shownCode} onClick={copyCode}>{copied?<Check size={13}/>:<Copy size={13}/>} {copied?'Copied':'Copy'}</button><button disabled={!shownCode} onClick={downloadCode}><Download size={13}/> Download</button><button disabled={!optimized} onClick={reset}><RotateCcw size={13}/> Reset</button></div></div>
        <div className="optimizer-editor">
          {!file ? <div className="optimizer-empty"><div><Upload size={25}/></div><b>Start with your source code</b><span>Upload a .py, .java, .js, .cpp or another supported source file.</span><button onClick={()=>uploadRef.current?.click()}>Choose code file</button></div> : tab==='diff' && optimized ? <div className="optimizer-diff">{diff.map((row,i)=><div key={`${row.kind}-${i}`} className={`optimizer-diff-row ${row.kind}`}><span>{row.kind==='added'?'+':row.kind==='removed'?'−':' '}</span><code>{row.text}</code></div>)}</div> : <div className="optimizer-source"><div className="optimizer-lines">{shownCode.split('\n').map((_,i)=><span key={i}>{i+1}</span>)}</div><pre><code>{shownCode}</code></pre></div>}
        </div>
        {optimized && <div className="optimizer-resultbar"><div><Check size={16}/><span><b>Optimized source generated</b><small>Review the diff and validation notes before adopting it.</small></span></div><span className="optimizer-ready-label">Ready for review</span></div>}
        {result?.optimizations?.length>0 && <div className="optimizer-findings"><b><Zap size={15}/> Optimization details</b>{result.optimizations.map((item,i)=><div key={i}><span>{item.impact || 'Suggested improvement'}</span><strong>{item.title || `Change ${i+1}`}</strong><p>{item.explanation || ''}</p></div>)}</div>}
      </section>

      <section className="optimizer-chat">
        <div className="optimizer-chat-title"><div><Bot size={19}/></div><span><b>Optimization assistant</b><small><i/> Ready to review your code</small></span></div>
        {result && <div className="optimizer-complexity"><div className="optimizer-panel-title"><Gauge size={15}/> Complexity estimate</div>{complexity.map(item=><div className="optimizer-complexity-row" key={item.label}><b>{item.label}</b><div><span>Original <strong>{item.before || 'Unknown'}</strong></span><span>Optimized <strong>{item.after || 'Unknown'}</strong></span></div></div>)}<small>AI static estimates only; assumptions should be reviewed.</small></div>}
        <div className="optimizer-messages">{messages.length===0 ? <div className="optimizer-welcome"><div><Bot size={25}/></div><h3>Make your code more efficient.</h3><p>Upload a file and choose an optimization goal. I'll explain the changes and return the complete source.</p><div>{quickPrompts.map(prompt=><button key={prompt} disabled={!file || busy} onClick={()=>submit(prompt)}>{prompt}<span>↗</span></button>)}</div></div> : messages.map((m,i)=><article className={`optimizer-message ${m.role}`} key={i}><b>{m.role==='assistant'?'TestPilot AI':'You'}</b><p>{m.content}</p>{m.summary?.length>0&&<div className="optimizer-summary"><strong>Changes made</strong>{m.summary.map((line,j)=><span key={j}>✓ {line}</span>)}</div>}{m.validation&&<div className="optimizer-validation"><strong>{m.validation.checked?(m.validation.passed?'Syntax check passed':'Syntax check failed'):'Validation not run'}</strong><span>{m.validation.details}</span></div>}{m.notice&&<small>{m.notice}</small>}</article>)}{busy&&<div className="optimizer-thinking"><i/><i/><i/> Analyzing optimization opportunities…</div>}</div>
        {error&&<div className="optimizer-error"><AlertCircle size={14}/>{error}</div>}
        <form className="optimizer-composer" onSubmit={e=>{e.preventDefault();submit();}}><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit();}}} placeholder="Ask for a specific optimization…" rows={2}/><div><small>Enter to send · Shift + Enter for new line</small><button type="submit" disabled={!file || busy || !input.trim()}><Send size={15}/></button></div></form>
      </section>
    </div>
    <div className="optimizer-metrics">{result && <><div><span>Original time</span><b>{result.original_time_complexity || 'Unknown'}</b></div><div><span>Optimized time</span><b>{result.optimized_time_complexity || 'Unknown'}</b></div><div><span>Original space</span><b>{result.original_space_complexity || 'Unknown'}</b></div><div><span>Optimized space</span><b>{result.optimized_space_complexity || 'Unknown'}</b></div></>}</div>
    {result?.runtime_benchmark && <div className="optimizer-safety"><AlertCircle size={15}/><span><b>Performance measurement:</b> {result.runtime_benchmark.reason} {result.behavior_preservation}</span></div>}
    <div className="optimizer-safety"><AlertCircle size={15}/><span>Uploaded code is sent to the configured Gemini API but is never executed by this service. Complexity values are AI estimates; syntax validation does not prove output equivalence or runtime performance. Run your own tests before adopting an optimization.</span></div>
  </div>;
}

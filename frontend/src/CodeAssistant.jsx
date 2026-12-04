import React, { useMemo, useRef, useState } from 'react';
import { Bot, Upload, Send, Copy, Download, RotateCcw, Check, FileCode2, Sparkles, ArrowLeftRight, AlertCircle } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';
const MAX_BYTES = 500_000;
const languageByExt = {py:'Python',java:'Java',js:'JavaScript',jsx:'JavaScript (React)',ts:'TypeScript',tsx:'TypeScript (React)',c:'C',cpp:'C++',h:'C/C++',hpp:'C++',cs:'C#',go:'Go',rs:'Rust',php:'PHP',rb:'Ruby',kt:'Kotlin',swift:'Swift',sql:'SQL'};

export default function CodeAssistant({ detectedErrors = [] }) {
  const [file, setFile] = useState(null);
  const [original, setOriginal] = useState('');
  const [corrected, setCorrected] = useState('');
  const [errors, setErrors] = useState(detectedErrors);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('Fix all errors in my code and return the complete corrected file.');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('corrected');
  const [copied, setCopied] = useState(false);
  const uploadRef = useRef(null);
  const activeCode = corrected || original;
  const ext = file?.name.split('.').pop()?.toLowerCase() || '';
  const language = languageByExt[ext] || 'Text';
  const diff = useMemo(() => {
    const a = original.split('\n'), b = (corrected || original).split('\n');
    const rows = []; const n = Math.max(a.length, b.length);
    for (let i=0;i<n;i++) { if (a[i] === b[i]) rows.push({type:'same', left:a[i] ?? '', right:b[i] ?? '', n:i+1}); else { if (a[i] !== undefined) rows.push({type:'removed',left:a[i],right:'',n:i+1}); if (b[i] !== undefined) rows.push({type:'added',left:'',right:b[i],n:i+1}); } }
    return rows;
  }, [original, corrected]);

  async function loadFile(selected) {
    if (!selected) return;
    if (selected.size > MAX_BYTES) { setError('Please upload a code file smaller than 500 KB.'); return; }
    const text = await selected.text();
    if (text.length > 100000) { setError('Please upload code containing no more than 100,000 characters.'); return; }
    setFile(selected); setOriginal(text); setCorrected(''); setMessages([]); setErrors(detectedErrors); setError(''); setTab('corrected');
  }
  async function sendMessage(customText) {
    const prompt = (customText ?? input).trim();
    if (!original) { setError('Upload a source code file first.'); return; }
    if (!prompt || busy) return;
    const next = [...messages, {role:'user', content:prompt}];
    setMessages(next); setInput(''); setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/api/code-assistant/chat`, {method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:file?.name || 'source.txt',language,code:activeCode,detected_errors:errors,messages:messages,message:prompt})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Assistant request failed.');
      setMessages([...next,{role:'assistant',content:data.answer,summary:data.summary || [],validation:data.validation,notice:data.notice}]);
      if (Array.isArray(data.issues)) setErrors(data.issues);
      if (typeof data.corrected_code === 'string' && data.corrected_code.trim()) { setCorrected(data.corrected_code); setTab('corrected'); }
    } catch (e) { setError(e.message || 'Could not contact the AI assistant.'); }
    finally { setBusy(false); }
  }
  async function copyCode() { try { await navigator.clipboard.writeText(activeCode); setCopied(true); setTimeout(()=>setCopied(false),1500); } catch { setError('Clipboard access is unavailable in this browser.'); } }
  function downloadCode() { const blob = new Blob([activeCode],{type:'text/plain;charset=utf-8'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=(file?.name || 'corrected-code.txt').replace(/(\.[^.]+)?$/, '-corrected$1'); a.click(); URL.revokeObjectURL(url); }
  function replaceOriginal() { if (!corrected) return; setOriginal(corrected); setCorrected(''); setTab('corrected'); setMessages(v=>[...v,{role:'assistant',content:'The corrected code is now the active source in this session. Your uploaded file on disk has not been changed.'}]); }

  return <div className="assistant-page">
    <div className="assistant-heading"><div><div className="assistant-kicker"><Sparkles size={14}/> TESTPILOT AI · CODE REPAIR</div><h1>AI Code Assistant</h1><p>Find the cause, repair the complete file, and review every change before using it.</p></div><span className="assistant-model"><span/> GEMINI POWERED</span></div>
    <div className="assistant-layout">
      <section className="assistant-workspace">
        <div className="assistant-filebar"><div className="assistant-file-icon"><FileCode2 size={18}/></div><div className="assistant-file-meta"><b>{file?.name || 'No source file selected'}</b><small>{file ? `${language} · ${(file.size/1024).toFixed(1)} KB` : 'Upload one source file to begin'}</small></div><button className="assistant-outline-btn" onClick={()=>uploadRef.current?.click()}><Upload size={15}/> {file?'Change file':'Upload code'}</button><input ref={uploadRef} hidden type="file" accept={Object.keys(languageByExt).map(x=>'.'+x).join(',')} onChange={e=>loadFile(e.target.files?.[0])}/></div>
        <div className="assistant-code-head"><div className="assistant-tabs"><button className={tab==='original'?'active':''} onClick={()=>setTab('original')}>Original</button><button className={tab==='corrected'?'active':''} onClick={()=>setTab('corrected')}>Corrected code {corrected&&<i className="assistant-ready-dot"/>}</button><button className={tab==='diff'?'active':''} onClick={()=>setTab('diff')}><ArrowLeftRight size={13}/> Compare</button></div><div className="assistant-code-actions"><button onClick={copyCode} disabled={!activeCode}>{copied?<Check size={14}/>:<Copy size={14}/>} {copied?'Copied':'Copy'}</button><button onClick={downloadCode} disabled={!activeCode}><Download size={14}/> Download</button></div></div>
        <div className="assistant-editor">
          {!file ? <div className="assistant-empty"><div><Upload size={25}/></div><b>Start with your code</b><span>Upload a .py, .java, .js, .cpp or other supported source file.</span><button className="assistant-primary" onClick={()=>uploadRef.current?.click()}>Choose code file</button></div> : tab==='diff' && corrected ? <div className="assistant-diff">{diff.map((r,i)=><div key={i} className={`diff-row ${r.type}`}><span>{r.type==='added'?'+':r.type==='removed'?'−':' '}</span><code>{r.type==='removed'?r.left:r.type==='added'?r.right:r.left}</code></div>)}</div> : <div className="assistant-source"><div className="assistant-line-numbers">{(tab==='original'?original:activeCode).split('\n').map((_,i)=><span key={i}>{i+1}</span>)}</div><pre><code>{tab==='original'?original:activeCode}</code></pre></div>}
        </div>
        {corrected && <div className="assistant-resultbar"><div><Check size={16}/><span><b>Corrected version generated</b><small>Review the code and validation notes before replacing your source.</small></span></div><button className="assistant-replace" onClick={replaceOriginal}><RotateCcw size={14}/> Use as current source</button></div>}
        {errors.length>0 && <div className="assistant-findings"><b><AlertCircle size={15}/> Issues identified</b>{errors.map((e,i)=><div key={i}><span>Line {e.line ?? '—'}</span><strong>{e.title || e.message || 'Code issue'}</strong><p>{e.explanation || e.description || ''}</p></div>)}</div>}
      </section>
      <section className="assistant-chat">
        <div className="assistant-chat-title"><div className="assistant-bot-icon"><Bot size={19}/></div><div><b>Debugging assistant</b><small><span/> Ready to help with your code</small></div></div>
        <div className="assistant-messages">{messages.length===0 ? <div className="assistant-welcome"><div className="assistant-welcome-icon"><Bot size={25}/></div><h3>Let's fix your code.</h3><p>Upload a file, then ask me to find bugs, explain errors, or generate a complete corrected version.</p><div className="assistant-suggestions">{['Fix all errors and return the complete code','Explain the bugs in my code','Improve time and space complexity','Explain the corrected code line by line'].map(s=><button key={s} onClick={()=>sendMessage(s)} disabled={!file || busy}>{s}<span>↗</span></button>)}</div></div> : messages.map((m,i)=><div className={`assistant-message ${m.role}`} key={i}><div className="assistant-message-avatar">{m.role==='assistant'?<Bot size={14}/>: 'Y'}</div><div className="assistant-message-body"><b>{m.role==='assistant'?'TestPilot AI':'You'}</b><p>{m.content}</p>{m.summary?.length>0&&<div className="assistant-summary"><b>Changes made</b>{m.summary.map((s,j)=><span key={j}>✓ {s}</span>)}</div>}{m.validation&&<div className="assistant-validation"><b>{m.validation.checked?(m.validation.passed?'Syntax check passed':'Syntax check failed'):'Validation not run'}</b><span>{m.validation.details}</span></div>}{m.notice&&<small>{m.notice}</small>}</div></div>)}{busy&&<div className="assistant-thinking"><i/><i/><i/> Reviewing your code…</div>}</div>
        {error&&<div className="assistant-error"><AlertCircle size={14}/>{error}</div>}
        <form className="assistant-composer" onSubmit={e=>{e.preventDefault();sendMessage();}}><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}}} placeholder="Ask TestPilot to debug or explain your code…" rows={2}/><div><span>Enter to send · Shift + Enter for new line</span><button type="submit" disabled={!file||busy||!input.trim()}><Send size={15}/></button></div></form>
      </section>
    </div>
    <div className="assistant-safety"><AlertCircle size={15}/><span>Safety note: uploaded code is sent to the configured AI provider. The server does not execute uploaded code. Python syntax or Java compilation checks run only when available; runtime behavior is not verified.</span></div>
  </div>;
}

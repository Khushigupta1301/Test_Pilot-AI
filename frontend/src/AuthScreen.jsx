import React, { useState } from 'react';
import { LockKeyhole, Sparkles } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API}/api/auth/${mode === 'signup' ? 'signup' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Authentication failed.');
      onAuthenticated(data);
    } catch (requestError) {
      setError(requestError.message || 'Could not reach the authentication service.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-brand"><span><Sparkles size={20}/></span><b>TestPilot<span> AI</span></b></div>
      <div className="auth-icon"><LockKeyhole size={19}/></div>
      <p className="auth-eyebrow">PRIVATE WORKSPACE</p>
      <h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
      <p className="auth-copy">Sign in to compare Java project snapshots and view your private analysis history.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>Email address
          <input type="email" autoComplete="email" required maxLength={254} value={email}
            onChange={event => setEmail(event.target.value)} placeholder="you@example.com"/>
        </label>
        <label>Password
          <input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required minLength={8} maxLength={128} value={password}
            onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters"/>
        </label>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="auth-switch">
        {mode === 'signup' ? 'Already have an account?' : 'New to TestPilot AI?'}
        <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }}>
          {mode === 'signup' ? 'Sign in' : 'Create account'}
        </button>
      </p>
      <div className="auth-private-note">Your account is stored locally. Analysis history is private to your account.</div>
    </section>
  </main>;
}

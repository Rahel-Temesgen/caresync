'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '../lib/api';
import { useTheme } from './theme-provider';

type LoginResult = { user: { id: string; role: string; displayName: string }; csrfToken: string; expiresAt: string };

export function StudentLogin() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const result = await apiFetch<LoginResult>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (result.user.role !== 'STUDENT') { await apiFetch('/auth/logout', { method: 'POST' }); throw new Error('This sign-in belongs to another CareSync portal.'); }
      router.replace('/');
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 401 ? 'Check your email and password, then try again.' : reason instanceof Error ? reason.message : 'Sign-in failed.');
    } finally { setBusy(false); }
  }

  return <main className="login-page">
    <div className="login-top"><a className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></a><button className="theme-toggle" onClick={toggleTheme} type="button">{theme === 'light' ? 'Dark mode' : 'Light mode'}</button></div>
    <section className="login-card">
      <p className="login-kicker">STUDENT PORTAL</p>
      <h1>Welcome back</h1>
      <p className="login-copy">Sign in with the account provided by your school.</p>
      <form onSubmit={submit}>
        <label htmlFor="student-email">School email</label>
        <input id="student-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="student-password">Password</label>
        <input id="student-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="login-footnote">Your school manages your account and learning records.</p>
    </section>
  </main>;
}

'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, ApiError, portalUrl } from '../lib/api';

type Role = 'STUDENT' | 'PARENT' | 'TEACHER' | 'ADMIN';
const labels: Record<Role, string> = { STUDENT: 'Student', PARENT: 'Parent', TEACHER: 'Teacher', ADMIN: 'Admin' };
export function PortalAuth({ role }: { role: Role }) {
  const router = useRouter(); const pathname = usePathname(); const registering = pathname === '/register';
  const [displayName, setDisplayName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [bootstrapSecret, setBootstrapSecret] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [adminBootstrapAllowed, setAdminBootstrapAllowed] = useState(false);
  useEffect(() => { if (role !== 'ADMIN' || !registering) return; let live = true; apiFetch<{ allowed: boolean }>('/auth/admin-bootstrap').then(({ allowed }) => { if (live) setAdminBootstrapAllowed(allowed); }).catch(() => { if (live) setAdminBootstrapAllowed(false); }); return () => { live = false; }; }, [role, registering]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await apiFetch<{ user: { role: Role } }>(registering ? '/auth/register' : '/auth/login', { method: 'POST', body: JSON.stringify(registering ? { displayName, email, password, role, ...(role === 'ADMIN' ? { bootstrapSecret } : {}) } : { email, password }) });
      if (result.user.role !== role) { window.location.assign(portalUrl(result.user.role)); return; }
      router.replace('/');
    } catch (reason) { setError(reason instanceof ApiError && reason.status === 401 ? 'Check your email and password, then try again.' : reason instanceof Error ? reason.message : 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><header className="auth-top"><Link className="brand" href="/"><span className="brand-mark">C.</span><span>caresync</span></Link><span className="auth-role">{labels[role]} portal</span></header><section className="auth-card"><p className="auth-kicker">{labels[role].toUpperCase()} PORTAL</p><h1>{registering ? 'Create your account' : 'Welcome back'}</h1><p className="auth-copy">{registering ? `Register for a CareSync ${labels[role].toLowerCase()} account.` : 'Sign in to continue to your school portal.'}</p>
    {role === 'ADMIN' && registering && !adminBootstrapAllowed ? <p className="auth-note">Administrator sign-up is closed because this school already has an administrator. Ask an administrator to create your account.</p> : <form onSubmit={submit}>{registering && <><label htmlFor="auth-name">Full name</label><input id="auth-name" autoComplete="name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></>}<label htmlFor="auth-email">Email</label><input id="auth-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /><label htmlFor="auth-password">Password</label><input id="auth-password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 10 : 1} required value={password} onChange={(e) => setPassword(e.target.value)} />{registering && role === 'ADMIN' && <><label htmlFor="bootstrap-secret">First administrator setup key</label><input id="bootstrap-secret" type="password" value={bootstrapSecret} onChange={(e) => setBootstrapSecret(e.target.value)} /></>}{error && <p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</button></form>}
    <p className="auth-switch">{registering ? 'Already registered?' : 'New to CareSync?'} <Link href={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link></p>{role === 'ADMIN' && registering && adminBootstrapAllowed && <p className="auth-note">After the first administrator is set up, additional admin accounts must be added by an administrator.</p>}
    {registering && role === 'STUDENT' && <p className="auth-note">Your school can place you in a class after registration.</p>}{registering && role === 'PARENT' && <p className="auth-note">An administrator can link your account to your child’s records.</p>}{registering && role === 'TEACHER' && <p className="auth-note">An administrator can add your classes and subjects.</p>}</section></main>;
}

export function PortalGate({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter(); const [ready, setReady] = useState(false);
  useEffect(() => { let live = true; apiFetch<{ user: { role: Role } }>('/auth/me').then(({ user }) => { if (!live) return; if (user.role !== role) window.location.assign(portalUrl(user.role)); else setReady(true); }).catch(() => { if (live) router.replace('/login'); }); return () => { live = false; }; }, [role, router]);
  if (!ready) return <main className="auth-loading">Loading your CareSync portal…</main>;
  return children;
}

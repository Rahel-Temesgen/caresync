'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { ApiError, apiFetch, loginPath, roleLabel, rolePath, type PortalRole } from '../lib/api';
import { ThemeToggle } from './theme-toggle';
import { useLanguage } from './language-provider';

const roleDetails: Record<PortalRole, string> = {
  STUDENT: 'Your classes, assignments, and learning progress.',
  PARENT: 'School updates and information for your family.',
  TEACHER: 'Your classes, schedules, and learning tools.',
  ADMIN: 'School records, people, and academic settings.',
};

export function PortalAuth({ role }: { role: PortalRole }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [mismatchRole, setMismatchRole] = useState<PortalRole | null>(null);
  const [busy, setBusy] = useState(false);
  const title = roleLabel(role);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(''); setMismatchRole(null);
    try {
      const result = await apiFetch<{ user: { role: PortalRole } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (result.user.role !== role) {
        setMismatchRole(result.user.role);
        return;
      }
      router.replace(rolePath(role));
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 401
        ? 'The email or password is incorrect. Check your details and try again.'
        : reason instanceof Error ? reason.message : 'Sign in could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page unified-auth-page">
    <header className="auth-top unified-auth-top">
      <Link className="welcome-brand" href="/" aria-label="Back to CareSync welcome page"><span className="brand-mark">C.</span><span>caresync</span></Link>
      <div className="welcome-header-actions"><span className="secure-note"><ShieldCheck size={15} /> Secure sign in</span><ThemeToggle /></div>
    </header>
    <section className="auth-card unified-auth-card" aria-labelledby="signin-title">
      <Link className="back-to-roles" href="/"><ArrowLeft size={15} /> {t('All portals')}</Link>
      <p className="auth-kicker">{title.toUpperCase()} PORTAL</p>
      <h1 id="signin-title">{t('Welcome back')}</h1>
      <p className="auth-copy">Sign in to continue to your {title.toLowerCase()} space.</p>
      <p className="role-login-context">{t(roleDetails[role])}</p>

      {mismatchRole ? <div className="role-mismatch" role="alert">
        <strong>This account belongs to the {roleLabel(mismatchRole)} portal.</strong>
        <p>Access to the {title} portal was denied. Your account’s role is verified by CareSync, so selecting a portal cannot change your permissions.</p>
        <Link className="mismatch-action" href={rolePath(mismatchRole)}>Continue to {roleLabel(mismatchRole)} portal <ArrowRight size={16} /></Link>
      </div> : <form className="unified-login-form" onSubmit={submit}>
        <label htmlFor="login-email">{t('Email address')}</label>
        <input id="login-email" type="email" autoComplete="username" required maxLength={320} value={email} onChange={(event) => { setEmail(event.target.value); setError(''); }} />
        <label htmlFor="login-password">{t('Password')}</label>
        <div className="password-field">
          <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required minLength={8} maxLength={128} value={password} onChange={(event) => { setPassword(event.target.value); setError(''); }} />
          <button className="password-visibility" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? t('Checking your account…') : `${t('Sign in')} · ${t(title)}`}</button>
        <p className="managed-account-note">{t('Your school manages CareSync accounts. Contact your school administrator if you need access.')}</p>
      </form>}
    </section>
  </main>;
}

export function PortalGate({ role, children }: { role: PortalRole; children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    apiFetch<{ user: { role: PortalRole } }>('/auth/me').then(({ user }) => {
      if (!live) return;
      if (user.role !== role) { router.replace(loginPath(role)); return; }
      setReady(true);
    }).catch(() => { if (live) router.replace(loginPath(role)); });
    return () => { live = false; };
  }, [role, router]);
  if (!ready) return <main className="auth-loading" aria-live="polite">Checking your CareSync access…</main>;
  return children;
}

'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch, loginPath, roleLabel, rolePath, type PortalRole } from '../lib/api';
import { ThemeToggle } from './theme-toggle';

const descriptions: Record<Exclude<PortalRole, 'STUDENT'>, string> = {
  PARENT: 'Your parent dashboard will be brought into the unified CareSync workspace in the next migration stage.',
  TEACHER: 'Your teacher dashboard will be brought into the unified CareSync workspace in the next migration stage.',
  ADMIN: 'Your school administration dashboard will be brought into the unified CareSync workspace in the next migration stage.',
};

export function RoleDashboardPlaceholder({ role }: { role: Exclude<PortalRole, 'STUDENT'> }) {
  const router = useRouter();
  async function logout() {
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch { /* The session may already have expired. */ }
    router.replace(loginPath(role));
  }
  return <main className="role-placeholder-page">
    <header className="role-placeholder-header"><Link className="welcome-brand" href={rolePath(role)}><span className="brand-mark">C.</span><span>caresync</span></Link><div className="welcome-header-actions"><ThemeToggle /><button className="placeholder-logout" type="button" onClick={logout}><LogOut size={16} /> Sign out</button></div></header>
    <section className="role-placeholder-card"><span className="role-icon"><ShieldCheck size={22} /></span><p className="auth-kicker">{roleLabel(role).toUpperCase()} PORTAL</p><h1>You’re signed in.</h1><p>{descriptions[role]}</p><div className="placeholder-note"><ShieldCheck size={17} /> Your account was verified as {roleLabel(role)} by the CareSync backend.</div><Link className="back-to-roles" href="/"><ArrowLeft size={15} /> Back to CareSync welcome</Link><span className="placeholder-next">More {roleLabel(role).toLowerCase()} pages are planned for a later stage <ArrowRight size={15} /></span></section>
  </main>;
}

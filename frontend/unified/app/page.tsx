'use client';

import Link from 'next/link';
import { ArrowRight, BookOpenCheck, GraduationCap, ShieldCheck, UsersRound } from 'lucide-react';
import { ThemeToggle } from '../components/theme-toggle';
import { useLanguage } from '../components/language-provider';

const roles = [
  { key: 'student', title: 'Student', description: 'See your classes, assignments, timetable, and learning progress.', icon: GraduationCap, detail: 'Your learning space' },
  { key: 'parent', title: 'Parent', description: 'Stay up to date with your child’s school life and progress.', icon: UsersRound, detail: 'Your family connection' },
  { key: 'teacher', title: 'Teacher', description: 'Manage classroom work, attendance, and student learning.', icon: BookOpenCheck, detail: 'Your teaching workspace' },
  { key: 'admin', title: 'Admin', description: 'Manage school accounts, people, and academic information.', icon: ShieldCheck, detail: 'Your school controls' },
] as const;

export default function Home() {
  const { t } = useLanguage();
  return <main className="welcome-page">
    <div className="welcome-orb welcome-orb-one" aria-hidden="true" />
    <div className="welcome-orb welcome-orb-two" aria-hidden="true" />
    <div className="welcome-shell">
      <header className="welcome-header">
        <Link className="welcome-brand" href="/" aria-label="CareSync home"><span className="brand-mark">C.</span><span>caresync</span></Link>
        <div className="welcome-header-actions"><span className="secure-note"><ShieldCheck size={15} /> {t('Secure school access')}</span><ThemeToggle /></div>
      </header>

      <section className="welcome-intro" aria-labelledby="welcome-title">
        <span className="welcome-eyebrow"><span className="eyebrow-dot" /> {t('YOUR SCHOOL, IN SYNC')}</span>
        <h1 id="welcome-title">{t('A brighter way to')}<br /><span>{t('stay connected.')}</span></h1>
        <p>{t('Learning, family, teaching, and school management come together in one place. Choose your CareSync space to sign in.')}</p>
      </section>

      <section className="role-grid" aria-label="Choose your CareSync portal">
        {roles.map(({ key, title, description, icon: Icon, detail }, index) => <article className={`role-card role-card-${key}`} key={key}>
          <div className="role-card-top"><span className="role-icon"><Icon size={22} strokeWidth={1.8} /></span><span className="role-index">0{index + 1}</span></div>
          <p className="role-detail">{t(detail)}</p>
          <h2>{t(title)}</h2>
          <p className="role-description">{t(description)}</p>
          <Link className="role-action" href={`/login/${key}`}>
            <span>{t('Sign in')} · {t(title)}</span><ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>)}
      </section>

      <footer className="welcome-footer"><span>CareSync connects your school community.</span><span>© {new Date().getFullYear()} CareSync</span></footer>
    </div>
  </main>;
}

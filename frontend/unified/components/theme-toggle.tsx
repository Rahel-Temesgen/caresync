'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './theme-provider';
import { LanguageSelector, useLanguage } from './language-provider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const next = theme === 'light' ? 'dark' : 'light';
  return <div className="theme-controls"><LanguageSelector /><button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
    {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}<span>{t(`${next} mode`)}</span>
  </button></div>;
}

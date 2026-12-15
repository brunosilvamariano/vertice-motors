'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { readPrivacyChoice } from '@/features/privacy/storage';
import { usePrivacy } from '@/features/privacy/PrivacyProvider';
import styles from './ThemeToggle.module.css';

export function ThemeToggle() {
  const { preferences }=usePrivacy();
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.dataset.theme === 'dark'); }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    if(preferences&&readPrivacyChoice()?.preferences)try { localStorage.setItem('vertice-theme', next ? 'dark' : 'light'); } catch {}
  }
  return <button type="button" className={`${styles.toggle} ${dark ? styles.dark : ''}`} onClick={toggle} aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'} title={dark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}>{dark ? <Moon size={23} strokeWidth={1.6}/> : <Sun size={24} strokeWidth={1.5}/>}</button>;
}

'use client';
import Link from 'next/link';
import { ShieldCheck, SlidersHorizontal } from 'lucide-react';
import styles from './PrivacyNotice.module.css';
export function PrivacyNotice({onChoose,onSettings}:{onChoose:(preferences:boolean)=>void;onSettings:()=>void}){
 return <aside className={styles.notice} role="region" aria-labelledby="privacy-notice-title"><div className={styles.heading}><span><ShieldCheck size={23} strokeWidth={1.6}/></span><div><p>PRIVACIDADE E COOKIES</p><h2 id="privacy-notice-title">Sua escolha vem primeiro.</h2></div></div><p className={styles.description}>Podemos guardar seu tema e seus favoritos neste navegador para sua próxima visita. Você decide. Não usamos rastreadores de publicidade ou análise de audiência nesta apresentação.</p><Link href="/privacidade" className={styles.policy}>Entenda nossa Política de Privacidade</Link><div className={styles.actions}><button onClick={()=>onChoose(false)}>Somente essenciais</button><button onClick={()=>onChoose(true)}>Permitir preferências</button></div><button className={styles.configure} onClick={onSettings}><SlidersHorizontal size={16}/>Configurar preferências</button></aside>;
}

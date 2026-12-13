'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { PRIVACY_KEY, PRIVACY_VERSION, PRIVACY_DURATION, PrivacyChoice, readPrivacyChoice, clearOptionalStorage } from './storage';
import { PrivacyNotice } from './PrivacyNotice';
import { PrivacySettings } from './PrivacySettings';

const PrivacyContext=createContext<{preferences:boolean;openSettings:()=>void}>({preferences:false,openSettings:()=>{}});
export const usePrivacy=()=>useContext(PrivacyContext);
export function PrivacyProvider({children}:{children:React.ReactNode}){
 const [ready,setReady]=useState(false);const [choice,setChoice]=useState<PrivacyChoice|null>(null);const [settings,setSettings]=useState(false);
 useEffect(()=>{
  function sync(){const stored=readPrivacyChoice();setChoice(stored);if(!stored?.preferences)clearOptionalStorage();setReady(true);}
  function storage(event:StorageEvent){if(event.key===PRIVACY_KEY||event.key===null)sync();}
  sync();window.addEventListener('storage',storage);window.addEventListener('focus',sync);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener('focus',sync);};
 },[]);
 useEffect(()=>{
  if(!choice)return;
  const timer=window.setTimeout(()=>{const current=readPrivacyChoice();setChoice(current);if(!current?.preferences)clearOptionalStorage();},Math.min(Math.max(choice.expiresAt-Date.now(),0),2147483647));
  return()=>window.clearTimeout(timer);
 },[choice]);
 const notice=ready&&!choice;
 useEffect(()=>{document.body.dataset.privacyNotice=String(notice||settings);return()=>{delete document.body.dataset.privacyNotice;};},[notice,settings]);
 function save(preferences:boolean){const now=Date.now();const next:PrivacyChoice={version:PRIVACY_VERSION,preferences,updatedAt:new Date(now).toISOString(),expiresAt:now+PRIVACY_DURATION};if(!preferences)clearOptionalStorage();try{localStorage.setItem(PRIVACY_KEY,JSON.stringify(next));if(preferences)localStorage.setItem('vertice-theme',document.documentElement.dataset.theme==='dark'?'dark':'light');}catch{}setChoice(next);setSettings(false);}
 return <PrivacyContext.Provider value={{preferences:!!choice?.preferences,openSettings:()=>setSettings(true)}}>{children}{notice&&!settings&&<PrivacyNotice onChoose={save} onSettings={()=>setSettings(true)}/>}{settings&&<PrivacySettings preferences={!!choice?.preferences} onSave={save} onClose={()=>setSettings(false)}/>}</PrivacyContext.Provider>;
}

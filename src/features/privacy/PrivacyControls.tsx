'use client';
import { SlidersHorizontal } from 'lucide-react';
import { usePrivacy } from './PrivacyProvider';

export function PrivacyControls(){
 const {openSettings}=usePrivacy();
 return <div className="privacy-controls"><p>Leia nossa política abaixo ou altere o que este navegador pode lembrar.</p><button className="button" onClick={openSettings}><SlidersHorizontal size={20}/>Gerenciar preferências</button></div>;
}

'use client';
import { createContext, useContext, useState } from 'react';
import type { Vehicle } from '@/data/vehicles';
import { ContactModal } from './ContactModal';
import { VisitModal } from './VisitModal';
const ContactContext=createContext<{openContact:(vehicle?:Vehicle)=>void;openVisit:(vehicle?:Vehicle)=>void}>({openContact:()=>{},openVisit:()=>{}});
export const useContact=()=>useContext(ContactContext);
export function ContactProvider({children}:{children:React.ReactNode}){const [state,setState]=useState<{vehicle?:Vehicle;intent:'contact'|'visit'}|null>(null);return <ContactContext.Provider value={{openContact:vehicle=>setState({vehicle,intent:'contact'}),openVisit:vehicle=>setState({vehicle,intent:'visit'})}}>{children}{state&&(state.intent==='visit'?<VisitModal vehicle={state.vehicle} onClose={()=>setState(null)}/>:<ContactModal vehicle={state.vehicle} onClose={()=>setState(null)}/>)}</ContactContext.Provider>;}

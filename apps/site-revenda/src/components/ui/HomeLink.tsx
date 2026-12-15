'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function HomeLink({children,onClick,...props}:{children:ReactNode;onClick?:()=>void;'aria-label'?:string}) {
 const pathname=usePathname();
 return <Link href="/#topo" {...props} onClick={event=>{
  onClick?.();
  if(pathname==='/'){
   event.preventDefault();
   window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
 }}>{children}</Link>;
}

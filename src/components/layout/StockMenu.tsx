'use client';
import Image from 'next/image';
import { BrandImage } from '@/components/ui/BrandImage';
import Link from 'next/link';
import { CarFront, ChevronDown, Eye } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useCatalog } from '@/features/inventory/CatalogProvider';
import { currency } from '@/lib/format';
import { vehicleImage } from '@/lib/vehicle-image';
import styles from './StockMenu.module.css';

export function StockMenu({onNavigate}:{onNavigate:()=>void}){
 const {vehicles,brands}=useCatalog();
 const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLButtonElement>(null);const id=useId();
 const featured=vehicles.find(v=>v.slug==='volkswagen-polo-highline-2024')||vehicles[0];
 function close(){setOpen(false);onNavigate();}
 useEffect(()=>{
  if(!open)return;
  function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node))setOpen(false);}
  document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 return <div ref={root} className={styles.root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
  <button ref={trigger} className={styles.trigger} aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(!open)} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setOpen(true);requestAnimationFrame(()=>root.current?.querySelector<HTMLAnchorElement>('a')?.focus());}}}>Nosso estoque <ChevronDown size={16} aria-hidden="true"/></button>
  {open&&<div id={id} className={styles.panel} role="region" aria-label="Explorar estoque">
   <div className={styles.brands}><p className={styles.eyebrow}>ENCONTRE SEU PRÓXIMO CAPÍTULO</p><h2>Qual marca acompanha você?</h2><p className={styles.intro}>Explore os veículos disponíveis por montadora.</p><div className={styles.brandGrid}>{brands.map(brand=>{const count=vehicles.filter(v=>v.brandId===brand.id).length;return <a key={brand.id} className={styles.brand} href={`/?marca=${brand.id}#estoque`} onClick={close}><span className={styles.logo}><BrandImage id={brand.id} name={brand.name} width={42} height={30}/></span><span>{brand.name}<small>{count} {count===1?'veículo':'veículos'}</small></span></a>;})}</div></div>
   {featured&&<Link href={`/veiculos/${featured.slug}`} className={styles.featured} onClick={close} aria-label={`Conhecer ${featured.brand} ${featured.model} ${featured.year}`}><Image src={vehicleImage(featured)} alt={`${featured.brand} ${featured.model}`} fill sizes="(max-width:950px) 1px, 500px"/><span className={styles.featuredBadge}>DO NOSSO ESTOQUE</span><div className={styles.featuredCopy}><span>{featured.year} · {featured.transmission}</span><strong>{featured.brand} {featured.model}</strong><div><span>{currency(featured.price)}</span><span className={styles.detail}>Conhecer o veículo <Eye size={16}/></span></div></div></Link>}
   <div className={styles.bottom}><p><strong>{vehicles.length} possibilidades.</strong> Um novo começo para você.</p><a href="/#estoque" className={styles.all} onClick={close}>Ver todos os veículos <CarFront size={20}/></a></div>
  </div>}
 </div>;
}

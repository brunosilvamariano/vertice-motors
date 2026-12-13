'use client';
import { HomeLink } from '@/components/ui/HomeLink';
import Link from 'next/link';
import Image from 'next/image';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CarFront, Menu, X, MessagesSquare } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { brands, vehicles } from '@/data/vehicles';
import { useContact } from '@/features/contact/ContactProvider';
import styles from './Header.module.css';
export function Header() {
 const [scrolled,setScrolled]=useState(false);
 useEffect(()=>{const update=()=>setScrolled(previous=>window.scrollY>48?true:window.scrollY<12?false:previous);update();window.addEventListener('scroll',update,{passive:true});return()=>window.removeEventListener('scroll',update);},[]);
 const [open,setOpen]=useState(false);const [stockOpen,setStockOpen]=useState(false);const stock=useRef<HTMLDivElement>(null);const stockButton=useRef<HTMLButtonElement>(null);const {openContact}=useContact();
 function close(){setOpen(false);setStockOpen(false);}
 useEffect(()=>{if(!stockOpen)return;function outside(event:PointerEvent){if(!stock.current?.contains(event.target as Node))setStockOpen(false);}document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[stockOpen]);
 return <header className={`${styles.shell} ${scrolled?styles.scrolled:''}`}><div className={styles.header}><HomeLink aria-label="Vértice Motors — início" onClick={close}><BrandLogo/></HomeLink><div className={styles.actions}><nav aria-label="Navegação principal" className={open?styles.open:''}><HomeLink onClick={close}>Início</HomeLink><Link href="/#sobre" onClick={close}>A Vértice</Link><div ref={stock} className={styles.stockMenu} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setStockOpen(false);stockButton.current?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setStockOpen(false);}}><button ref={stockButton} className={styles.stockTrigger} aria-expanded={stockOpen} aria-controls="stock-submenu" onClick={()=>setStockOpen(!stockOpen)} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setStockOpen(true);requestAnimationFrame(()=>stock.current?.querySelector<HTMLAnchorElement>('a')?.focus());}}}>Nosso estoque <span aria-hidden="true" className={stockOpen?styles.plusOpen:''}>+</span></button>{stockOpen&&<div id="stock-submenu" className={styles.submenu}><a href="/#estoque" className={styles.stockAll} onClick={close}><CarFront size={22}/><span>Ver todos os veículos<small>Explore o estoque completo</small></span></a><div className={styles.brandList}>{brands.map(brand=>{const count=vehicles.filter(v=>v.brandId===brand.id).length;return <a key={brand.id} href={`/?marca=${brand.id}#estoque`} className={styles.stockLink} onClick={close}><Image src={`/brands/${brand.id}.png`} alt="" width={34} height={26}/><span>{brand.name}<small>{count} {count===1?'veículo':'veículos'}</small></span></a>;})}</div></div>}</div><button onClick={()=>{openContact();close();}}>Fale com a gente <MessagesSquare size={19}/></button></nav><button className={styles.menu} aria-label={open?'Fechar menu':'Abrir menu'} aria-expanded={open} onClick={()=>{setOpen(!open);setStockOpen(false);}}>{open?<X/>:<Menu/>}</button></div></div></header>;
}

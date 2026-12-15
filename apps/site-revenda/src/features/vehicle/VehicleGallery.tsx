'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { vehicleImage } from '@/lib/vehicle-image';
import type { Vehicle } from '@/data/vehicles';
import styles from './VehicleGallery.module.css';


export function VehicleGallery({ vehicle }: { vehicle: Vehicle }) {
  const views=vehicle.photos?.map((_,i)=>`Foto ${i+1}`)||['Visão completa','Detalhe frontal','Detalhe lateral'];
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const source = vehicle.photos?.[active]||vehicleImage(vehicle);
  useEffect(() => {
    if (!expanded) { dialog.current?.close(); return; }
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; opener.current?.focus(); };
  }, [expanded]);
  function move(direction: number) { setActive(current => (current + direction + views.length) % views.length); }
  return <section className={styles.gallery} aria-label={`Galeria de ${vehicle.brand} ${vehicle.model}`} aria-roledescription="carrossel">
    <div className={styles.main} onTouchStart={e => { touchStart.current = e.changedTouches[0].clientX; }} onTouchEnd={e => { if(touchStart.current !== null){ const delta = e.changedTouches[0].clientX - touchStart.current; if(Math.abs(delta)>45)move(delta < 0 ? 1 : -1); touchStart.current=null; } }}>
      <button ref={opener} className={`${styles.photo} ${vehicle.photos?'':styles[`view${active}`]}`} onClick={() => setExpanded(true)} aria-label={`Ampliar foto de ${vehicle.brand} ${vehicle.model}`}><Image unoptimized={/^https?:/.test(source)} src={source} alt={`${vehicle.brand} ${vehicle.model} — ${views[active]}`} fill priority sizes="(max-width:900px) 100vw, 65vw"/><span className={styles.zoom}><Expand size={20}/> Ampliar foto</span></button>
      <button className={`${styles.arrow} ${styles.previous}`} aria-label="Foto anterior" onClick={() => move(-1)}><ChevronLeft size={24}/></button>
      <button className={`${styles.arrow} ${styles.next}`} aria-label="Próxima foto" onClick={() => move(1)}><ChevronRight size={24}/></button>
      <p className={styles.count} aria-live="polite">{active + 1} / {views.length} · {views[active]}</p>
    </div>
    <div className={styles.thumbs} aria-label="Escolher visualização">{views.map((label,index) => <button key={label} className={`${styles.thumb} ${vehicle.photos?'':styles[`view${index}`]}`} onClick={() => setActive(index)} aria-label={label} aria-pressed={active===index}><Image unoptimized={/^https?:/.test(vehicle.photos?.[index]||source)} src={vehicle.photos?.[index]||source} alt="" fill sizes="(max-width:600px) 30vw, 160px"/><span>{label}</span></button>)}</div>
    <dialog ref={dialog} className={styles.lightbox} onCancel={() => setExpanded(false)} aria-label="Galeria ampliada do veículo"><button className={styles.close} onClick={() => setExpanded(false)} aria-label="Fechar galeria"><X size={26}/></button><div className={`${styles.fullPhoto} ${vehicle.photos?'':styles[`view${active}`]}`}><Image unoptimized={/^https?:/.test(source)} src={source} alt={`${vehicle.brand} ${vehicle.model} — ${views[active]}`} fill sizes="90vw"/></div><div className={styles.controls}><button onClick={() => move(-1)} aria-label="Foto anterior ampliada"><ChevronLeft/></button><span>{views[active]} · {active+1} / {views.length}</span><button onClick={() => move(1)} aria-label="Próxima foto ampliada"><ChevronRight/></button></div></dialog>
  </section>;
}

'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, Fuel, Gauge, Heart, Settings2 } from 'lucide-react';
import { vehicleImage } from '@/lib/vehicle-image';
import type { Vehicle } from '@/data/vehicles';
import { currency, mileage } from '@/lib/format';
import { useContact } from '@/features/contact/ContactProvider';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import styles from './VehicleCard.module.css';
export function VehicleCard({ vehicle: v, favorite, onFavorite }: { vehicle: Vehicle; favorite: boolean; onFavorite: () => void }) {
  const { openContact } = useContact();
  return <article className={styles.card}><div className={styles.photo}><Link href={`/veiculos/${v.slug}`} aria-label={`Ver ${v.brand} ${v.model} ${v.year}`}><Image unoptimized={/^https?:/.test(vehicleImage(v))} src={vehicleImage(v)} alt={`${v.brand} ${v.model} ${v.color}`} fill sizes="(max-width:600px) 100vw, (max-width:1050px) 50vw, 25vw" /></Link>{v.badge && <span className={styles.badge}>{v.badge}</span>}<button className={`${styles.favorite} ${favorite ? styles.saved : ''}`} onClick={onFavorite} aria-label={`${favorite ? 'Remover' : 'Adicionar'} ${v.model} ${v.year} ${favorite ? 'dos' : 'aos'} favoritos`} aria-pressed={favorite}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} /></button><span className={styles.view}>CONHEÇA CADA DETALHE <Eye size={17} /></span></div><div className={styles.body}><div className={styles.year}><span>{v.year}</span></div><Link href={`/veiculos/${v.slug}`} className={styles.title}><h3>{v.brand} {v.model}</h3></Link><p className={styles.version}>{v.version}</p><strong className={styles.price}>{currency(v.price)}</strong></div><div className={styles.specs}><span><Gauge size={15} />{mileage(v.km)}</span><span><Settings2 size={15} />{v.transmission}</span><span><Fuel size={15} />{v.fuel}</span></div><button className={styles.contact} onClick={() => openContact(v)}><WhatsAppIcon size={22} />Tenho interesse</button></article>;
}

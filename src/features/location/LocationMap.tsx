"use client";
import Image from "next/image";
import { MapPin, Navigation, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/features/companies/SiteProvider";
import styles from "./LocationMap.module.css";
export function LocationMap() {
  const site = useSite();
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pinned) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setPinned(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setPinned(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [pinned]);
  return (
    <div ref={root} className={styles.map} aria-label="Localização da revenda">
      <Image
        src="/images/world-map.svg"
        alt="Mapa-múndi pontilhado"
        fill
        sizes="(max-width:900px) 100vw, 45vw"
        className={styles.world}
      />
      <span className={styles.coordinates}>{site.name}</span>
      <div
        className={[
          styles.point,
          pinned ? styles.pinned : "",
          dismissed ? styles.dismissed : "",
        ].join(" ")}
      >
        <button
          className={styles.marker}
          aria-label="Ver endereço da revenda"
          aria-expanded={pinned}
          onPointerEnter={() => setDismissed(false)}
          onClick={() => {
            setDismissed(false);
            setPinned(!pinned);
          }}
        >
          <MapPin size={43} fill="currentColor" strokeWidth={1.4} />
          <span />
        </button>
        <div
          className={styles.card}
          role="group"
          aria-label={site.locationName}
        >
          <button
            className={styles.close}
            onClick={(e) => {
              setPinned(false);
              setDismissed(true);
              e.currentTarget.blur();
            }}
            aria-label="Fechar endereço"
          >
            <X size={15} />
          </button>
          <div className={styles.photo}>
            <Image
              src="/images/vehicles/polo.webp"
              alt={`Veículo da ${site.name}`}
              fill
              sizes="230px"
            />
          </div>
          <div className={styles.info}>
            <strong>{site.locationName}</strong>
            <p>{site.address}</p>
            <a href={site.mapsUrl} target="_blank" rel="noreferrer">
              Como chegar <Navigation size={14} />
            </a>
          </div>
        </div>
      </div>
      <span className={styles.hint}>
        <span className={styles.hintDesktop}>
          Passe o mouse ou toque no marcador
        </span>
        <span className={styles.hintMobile}>
          Toque no marcador para ver o endereço
        </span>
      </span>
    </div>
  );
}

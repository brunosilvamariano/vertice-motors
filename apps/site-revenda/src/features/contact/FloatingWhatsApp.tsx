"use client";
import { useSite } from "@/features/companies/SiteProvider";

import { usePathname } from "next/navigation";
import { useCatalog } from "@/features/inventory/CatalogProvider";
import { useContact } from "./ContactProvider";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import styles from "./FloatingWhatsApp.module.css";

export function FloatingWhatsApp() {
  const site = useSite();
  const { vehicles } = useCatalog();
  const pathname = usePathname();
  const vehicle = vehicles.find(
    (item) => pathname === `/veiculos/${item.slug}`,
  );
  const { openContact } = useContact();
  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => openContact(vehicle)}
      aria-label={
        vehicle
          ? `Falar no WhatsApp sobre ${vehicle.brand} ${vehicle.model}`
          : `Falar com a ${site.name} pelo WhatsApp`
      }
    >
      <WhatsAppIcon variant="plain" size={32} />
      <span className={styles.copy}>
        <small>Fale com a gente</small>
        <strong>WhatsApp</strong>
      </span>
    </button>
  );
}

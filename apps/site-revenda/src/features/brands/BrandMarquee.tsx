"use client";

import { BrandImage } from "@/components/ui/BrandImage";
import { useCatalog } from "@/features/inventory/CatalogProvider";
import styles from "./BrandMarquee.module.css";
function Track() {
  const { brands } = useCatalog();
  return (
    <div className={styles.track}>
      {[0, 1, 2, 3].map((n) => (
        <div className={styles.group} key={n} aria-hidden={n > 0}>
          {brands.map((brand) => (
            <BrandImage
              key={brand.id}
              id={brand.id}
              name={brand.name}
              width={110}
              height={54}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
export function BrandMarquee() {
  return (
    <section className={styles.marquee} aria-label="Marcas do nosso estoque">
      <div className={styles.window}>
        <Track />
      </div>
      <div className={styles.center}>
        <svg viewBox="0 0 420 180" aria-hidden="true">
          <path d="M0 120 80 20 210 0 350 20 420 130 310 180 100 170ZM0 120 350 20 100 170 210 0 310 180 80 20 420 130 0 120M0 120 210 0 420 130 100 170 350 20 310 180 0 120" />
        </svg>
        <span>
          GRANDES MARCAS.
          <br />
          <strong>NOVOS CAMINHOS.</strong>
        </span>
      </div>
      <div className={`${styles.window} ${styles.right}`} aria-hidden="true">
        <Track />
      </div>
    </section>
  );
}

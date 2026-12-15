"use client";
import Image from "next/image";
import { BrandImage } from "@/components/ui/BrandImage";
import Link from "next/link";
import {
  Rocket,
  Search,
  CalendarDays,
  MapPin,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import { useCatalog } from "@/features/inventory/CatalogProvider";
import { useSite } from "@/features/companies/SiteProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useContact } from "@/features/contact/ContactProvider";
import { LocationMap } from "@/features/location/LocationMap";
import { HomeLink } from "@/components/ui/HomeLink";
import styles from "./Footer.module.css";
export function Footer() {
  const site = useSite();
  const { vehicles, brands } = useCatalog();
  const { openContact, openVisit } = useContact();
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.top}>
          <HomeLink aria-label={`${site.name} início`}>
            <BrandLogo />
          </HomeLink>
          <span>Grandes escolhas. Novos caminhos.</span>
          <a href="#topo" className={styles.back}>
            Voltar ao topo <Rocket size={21} strokeWidth={1.6} />
          </a>
        </div>
        <div className={styles.grid}>
          <section className={styles.explore}>
            <p className="eyebrow">Seu próximo carro está aqui</p>
            <h2>EXPLORE NOSSAS MARCAS.</h2>
            <div className={styles.brandGrid}>
              {brands.map((brand) => (
                <a
                  key={brand.id}
                  href={`/?marca=${brand.id}#estoque`}
                  className={styles.brand}
                >
                  <span className={styles.brandIcon}>
                    <BrandImage
                      id={brand.id}
                      name={brand.name}
                      width={46}
                      height={30}
                    />
                  </span>
                  <span>
                    {brand.name}
                    <small>
                      {vehicles.filter((v) => v.brandId === brand.id).length}{" "}
                      veículo
                      {vehicles.filter((v) => v.brandId === brand.id).length ===
                      1
                        ? ""
                        : "s"}
                    </small>
                  </span>
                  <Search size={18} />
                </a>
              ))}
            </div>
            <div className={styles.cta}>
              <ShieldCheck size={28} strokeWidth={1.4} />
              <div>
                <h3>A ESCOLHA CERTA COMEÇA COM UMA CONVERSA.</h3>
                <p>
                  Tire suas dúvidas sobre o carro ou escolha um dia para
                  conhecer de perto.
                </p>
                <div className={styles.ctaLinks}>
                  <button onClick={() => openContact()}>
                    <WhatsAppIcon size={20} />
                    Falar no WhatsApp
                  </button>
                  <button onClick={() => openVisit()}>
                    <CalendarDays size={19} />
                    Planejar uma visita
                  </button>
                </div>
              </div>
            </div>
          </section>
          <section className={styles.location}>
            <p className="eyebrow">Mais perto da sua próxima conquista</p>
            <h2>CONECTE-SE. ENCONTRE-NOS.</h2>
            <div className={styles.mapRow}>
              <LocationMap />
              <div
                className={styles.actions}
                role="group"
                aria-label="Redes sociais e localização"
              >
                <button
                  className={styles.whatsapp}
                  onClick={() => openContact()}
                  aria-label="Conversar no WhatsApp"
                  title="WhatsApp"
                >
                  <WhatsAppIcon variant="plain" size={24} />
                </button>
                {site.facebook && (
                  <a
                    href={site.facebook}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                  >
                    <SocialIcon name="facebook" size={21} />
                  </a>
                )}
                {site.instagram && (
                  <a
                    href={site.instagram}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                  >
                    <SocialIcon name="instagram" size={21} />
                  </a>
                )}
                {site.mapsUrl && (
                  <a
                    href={site.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Abrir rotas para a revenda"
                    title="Como chegar"
                  >
                    <MapPin size={22} strokeWidth={1.7} />
                  </a>
                )}
              </div>
            </div>
            <div className={styles.address}>
              <MapPin size={25} strokeWidth={1.5} />
              <div>
                <h3>ONDE ENCONTRAR.</h3>
                <strong>{site.locationName}</strong>
                <p>{site.address}</p>
                {site.mapsUrl && (
                  <a href={site.mapsUrl} target="_blank" rel="noreferrer">
                    Traçar minha rota
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>
        <div className={styles.bottom}>
          <span>
            © {new Date().getFullYear()} {site.name}.
          </span>
          <Link href="/privacidade">Privacidade e cookies</Link>
          <a
            className={styles.credit}
            href="https://www.clarideias.com.br/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Desenvolvido por Clarideias Digital — abre em nova aba"
          >
            <span>Desenvolvido por</span>
            <Image src="/brands/clarideias.png" alt="" width={30} height={31} />
            <span className={styles.creditName}>
              <strong>Clarideias</strong>
              <small>Digital</small>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}

"use client";
import { useSite } from "@/features/companies/SiteProvider";
import Image from "next/image";
import Link from "next/link";
import { CarFront, ShieldCheck } from "lucide-react";
import styles from "./Hero.module.css";
export function Hero() {
  const site = useSite();
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <Image
        src="/images/hero/hero.webp"
        alt="Volkswagen Polo cinza em um estúdio com iluminação laranja"
        fill
        priority
        sizes="100vw"
        className={styles.photo}
      />
      <div className={styles.shade} />
      <div className={`container ${styles.content}`}>
        <p className="eyebrow">A direção certa para sua próxima conquista</p>
        <h1 id="hero-title">
          SEU PRÓXIMO CARRO.
          <br />
          <span>SEU NOVO COMEÇO.</span>
        </h1>
        <p className={styles.description}>
          Não é só sobre chegar lá.
          <br />É sobre escolher como você vai.
        </p>
        <Link href="#estoque" className="button">
          Explore nosso estoque <CarFront size={24} strokeWidth={1.7} />
        </Link>
      </div>
      <div className={`container ${styles.bottom}`}>
        <span>
          <ShieldCheck size={24} strokeWidth={1.6} /> Escolhas que inspiram
          confiança.
        </span>
        <span className={styles.index}>
          01 <i>/</i> {site.name.toLocaleUpperCase("pt-BR")}
        </span>
      </div>
      <div className={styles.vertical}>FEITO PARA O SEU PRÓXIMO CAPÍTULO</div>
    </section>
  );
}

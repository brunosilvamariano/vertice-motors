"use client";
import { useSite } from "@/features/companies/SiteProvider";
import { Route, CarFront } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import styles from "./About.module.css";
export function About() {
  const site = useSite();
  return (
    <section id="sobre" className={styles.about}>
      <Reveal className="container">
        <p className="eyebrow">
          Muito mais que uma revenda. Um ponto de partida.
        </p>
        <h2>
          DA NOSSA GARAGEM PARA A SUA <span>PRÓXIMA GRANDE HISTÓRIA.</span>
        </h2>
        <div className={styles.bottom}>
          <Route size={32} strokeWidth={1.6} />
          <p>
            Todo carro tem uma história. A próxima pode ser a sua.
            <br />
            Encontre na {site.name} o carro que combina com seu momento, seu
            estilo e o caminho que você quer seguir.
          </p>
          <a href="#estoque">
            SEU PRÓXIMO CARRO ESTÁ AQUI <CarFront size={24} strokeWidth={1.7} />
          </a>
        </div>
      </Reveal>
    </section>
  );
}

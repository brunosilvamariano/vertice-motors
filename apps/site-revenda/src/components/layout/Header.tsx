"use client";
import { HomeLink } from "@/components/ui/HomeLink";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Menu, X, MessagesSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { useContact } from "@/features/contact/ContactProvider";
import { StockMenu } from "./StockMenu";
import styles from "./Header.module.css";
import { useSite } from "@/features/companies/SiteProvider";

export function Header() {
  const site = useSite();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { openContact } = useContact();
  useEffect(() => {
    const update = () =>
      setScrolled((previous) =>
        window.scrollY > 48 ? true : window.scrollY < 12 ? false : previous,
      );
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  function close() {
    setOpen(false);
  }
  return (
    <header
      className={`${styles.shell} ${scrolled ? styles.scrolled : ""} ${open ? styles.mobileOpen : ""}`}
    >
      <div className={styles.header}>
        <HomeLink aria-label={`${site.name} — início`} onClick={close}>
          <BrandLogo />
        </HomeLink>
        <div className={styles.actions}>
          <nav
            aria-label="Navegação principal"
            className={open ? styles.open : ""}
          >
            <HomeLink onClick={close}>Início</HomeLink>
            <a href="/#sobre" onClick={close}>
              {site.name === "Vértice Motors" ? "A Vértice" : "A revenda"}
            </a>
            <StockMenu
              key={open ? "mobile-open" : "closed"}
              onNavigate={close}
            />
            <button
              onClick={() => {
                openContact();
                close();
              }}
            >
              Fale com a gente <MessagesSquare size={19} />
            </button>
          </nav>
          <button
            className={styles.menu}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Route,
  RotateCcw,
  BadgeCheck,
  Heart,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useCatalog } from "@/features/inventory/CatalogProvider";
import { VehicleCard } from "./VehicleCard";
import { Reveal } from "@/components/ui/Reveal";
import { Select } from "@clarideias/compartilhado/ui/Select";
import { readPrivacyChoice } from "@/features/privacy/storage";
import { usePrivacy } from "@/features/privacy/PrivacyProvider";
import styles from "./Inventory.module.css";
import { useSite } from "@/features/companies/SiteProvider";
export function Inventory() {
  const site = useSite();
  const { vehicles, brands } = useCatalog();
  const { preferences } = usePrivacy();
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [transmission, setTransmission] = useState("");
  const [category, setCategory] = useState("Todos");
  const [sort, setSort] = useState("featured");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filters, setFilters] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get("marca");
    if (selected && brands.some((b) => b.id === selected)) setBrand(selected);
  }, []);
  useEffect(() => {
    if (!preferences || !readPrivacyChoice()?.preferences) return;
    try {
      const raw = localStorage.getItem("vertice-favorites");
      if (raw) {
        const stored = JSON.parse(raw);
        if (Array.isArray(stored))
          setFavorites(stored.filter((v) => typeof v === "string"));
      } else
        localStorage.setItem("vertice-favorites", JSON.stringify(favorites));
    } catch {}
  }, [preferences]);
  function toggle(slug: string) {
    const next = favorites.includes(slug)
      ? favorites.filter((s) => s !== slug)
      : [...favorites, slug];
    setFavorites(next);
    if (preferences && readPrivacyChoice()?.preferences)
      try {
        localStorage.setItem("vertice-favorites", JSON.stringify(next));
      } catch {}
  }
  const filtered = useMemo(() => {
    const q = query.toLocaleLowerCase("pt-BR").trim();
    const result = vehicles.filter(
      (v) =>
        `${v.brand} ${v.model} ${v.version} ${v.year}`
          .toLocaleLowerCase("pt-BR")
          .includes(q) &&
        (!brand || v.brandId === brand) &&
        (!transmission || v.transmission === transmission) &&
        (category === "Todos" || v.category === category) &&
        (!onlyFavorites || favorites.includes(v.slug)) &&
        (!minPrice || v.price >= Number(minPrice)) &&
        (!maxPrice || v.price <= Number(maxPrice)),
    );
    return result.sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : sort === "year"
            ? b.year - a.year
            : 0,
    );
  }, [
    vehicles,
    query,
    brand,
    transmission,
    category,
    sort,
    onlyFavorites,
    favorites,
    minPrice,
    maxPrice,
  ]);
  const reset = () => {
    setQuery("");
    setBrand("");
    setTransmission("");
    setCategory("Todos");
    setOnlyFavorites(false);
    setMinPrice("");
    setMaxPrice("");
  };
  return (
    <section id="estoque" className={styles.section}>
      <div className="container">
        <Reveal>
          <div className={styles.heading}>
            <div>
              <p className="eyebrow">Encontre o carro que acompanha você</p>
              <h2>
                ESCOLHA SEU
                <br />
                <span>PRÓXIMO DESTINO.</span>
              </h2>
            </div>
            <p>
              Do primeiro carro à próxima conquista.
              <br />
              Seu novo caminho está no nosso estoque.
              <Route size={30} strokeWidth={1.5} />
            </p>
          </div>
        </Reveal>
        <div className={styles.toolbar}>
          <div
            className={styles.tabs}
            role="group"
            aria-label="Categoria do veículo"
          >
            {["Todos", ...new Set(vehicles.map((v) => v.category))].map((t) => (
              <button
                key={t}
                onClick={() => setCategory(t)}
                className={category === t ? styles.active : ""}
              >
                {t === "Todos" ? "Todos" : t}
                {t === "Todos" && (
                  <span>{vehicles.length.toString().padStart(2, "0")}</span>
                )}
              </button>
            ))}
          </div>
          <button
            className={`${styles.favorites} ${onlyFavorites ? styles.selected : ""}`}
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            aria-pressed={onlyFavorites}
          >
            <Heart size={15} fill={onlyFavorites ? "currentColor" : "none"} />
            Favoritos {favorites.length > 0 && `(${favorites.length})`}
          </button>
        </div>
        <div className={styles.searchbar}>
          <label className={styles.search}>
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Qual carro você procura?"
              aria-label="Buscar veículo"
            />
            {query && (
              <button aria-label="Limpar busca" onClick={() => setQuery("")}>
                <X size={15} />
              </button>
            )}
          </label>
          <label className={styles.select}>
            <span>Marca</span>
            <Select
              label="Filtrar por marca"
              value={brand}
              onChange={setBrand}
              options={[
                { value: "", label: "Todas" },
                ...brands.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </label>
          <label className={styles.select}>
            <span>Câmbio</span>
            <Select
              label="Filtrar por câmbio"
              value={transmission}
              onChange={setTransmission}
              options={[
                { value: "", label: "Todos" },
                ...["Manual", "Automático"].map((v) => ({
                  value: v,
                  label: v,
                })),
              ]}
            />
          </label>
          <button
            aria-label="Filtros de preço"
            className={styles.filterButton}
            onClick={() => setFilters(!filters)}
            aria-expanded={filters}
          >
            <SlidersHorizontal size={17} />
            <span>Filtrar por preço</span>
          </button>
        </div>
        {filters && (
          <div className={styles.extra}>
            <label>
              Preço mínimo
              <input
                type="number"
                min="0"
                step="1000"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="R$ 0"
              />
            </label>
            <label>
              Preço máximo
              <input
                type="number"
                min="0"
                step="1000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Sem limite"
              />
            </label>
            <button onClick={reset}>
              Limpar filtros <X size={14} />
            </button>
          </div>
        )}
        <div className={styles.results}>
          <p aria-live="polite">
            <strong>{filtered.length.toString().padStart(2, "0")}</strong>{" "}
            veículos encontrados
          </p>
          <label>
            Ordenar por:{" "}
            <Select
              label="Ordenar veículos"
              value={sort}
              onChange={setSort}
              options={[
                { value: "featured", label: "Relevância" },
                { value: "low", label: "Menor preço" },
                { value: "high", label: "Maior preço" },
                { value: "year", label: "Mais novos" },
              ]}
            />
          </label>
        </div>
        <div className={styles.grid}>
          {filtered.map((v) => (
            <VehicleCard
              key={v.slug}
              vehicle={v}
              favorite={favorites.includes(v.slug)}
              onFavorite={() => toggle(v.slug)}
            />
          ))}
        </div>
        {filtered.length === 0 && (
          <div className={styles.empty}>
            <Search size={35} />
            <h3>Nenhum carro por aqui. Ainda.</h3>
            <p>
              Tente outra busca ou ajuste os filtros para encontrar seu próximo
              carro.
            </p>
            <button className="button" onClick={reset}>
              Limpar filtros <RotateCcw size={18} />
            </button>
          </div>
        )}
        <div className={styles.end}>
          <span>Seu próximo capítulo merece a escolha certa.</span>
          <span>
            {site.name.toLocaleUpperCase("pt-BR")} <BadgeCheck size={18} />
          </span>
        </div>
      </div>
    </section>
  );
}

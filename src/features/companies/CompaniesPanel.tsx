"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Plus, Globe, Copy, Check } from "lucide-react";
import { Modal } from "@/features/admin/Forms";
import type { PublicCompany } from "./validation";
import styles from "@/features/admin/Admin.module.css";
type Company = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  public_data: PublicCompany;
  domains: { hostname: string }[];
};
export function CompaniesPanel() {
  const [companies, setCompanies] = useState<Company[]>([]),
    [selected, setSelected] = useState<Company | null | undefined>(undefined),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(""),
    [origin, setOrigin] = useState("");
  async function refresh() {
    const response = await fetch("/api/companies", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    setCompanies(data.companies);
  }
  useEffect(() => {
    setOrigin(window.location.origin);
    void refresh().catch((e) => setError(e.message));
  }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const publicData = Object.fromEntries(
        [
          "whatsapp",
          "accentLight",
          "accentDark",
          "logoUrl",
          "facebook",
          "instagram",
          "address",
          "locationName",
          "mapsUrl",
          "siteUrl",
        ].map((key) => [key, String(form.get(key) || "")]),
      );
      const response = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected?.id,
          name: form.get("name"),
          slug: selected?.slug || form.get("slug"),
          domains: String(form.get("domains") || "")
            .split(/[\s,;]+/)
            .filter(Boolean),
          publicData,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      await refresh();
      setSelected(undefined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className={styles.notice}>
        <Building2 size={22} />
        Cada revenda possui seu próprio estoque, clientes e financeiro. Seu
        acesso técnico administra a configuração e os acessos, sem consultar a
        operação financeira.
      </p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.toolbar}>
        <h2>Revendas cadastradas</h2>
        <button
          className={styles.primary}
          onClick={() => {
            setError("");
            setSelected(null);
          }}
        >
          <Plus size={17} />
          Cadastrar revenda
        </button>
      </div>
      <div className={styles.teamList}>
        {companies.map((company) => (
          <section className={styles.panel} key={company.id}>
            <div className={styles.toolbar}>
              <h2>{company.name}</h2>
              <span className={styles.badge}>
                {company.active ? "Ativa" : "Suspensa"}
              </span>
            </div>
            <p className={styles.help}>
              {company.domains.map((domain) => domain.hostname).join(" · ") ||
                "Domínio do site ainda não vinculado"}
            </p>
            <label style={{ marginTop: 18 }}>
              Catálogo público para integração
              <input
                readOnly
                value={`${origin}/api/public/dealerships/${company.slug}/vehicles`}
              />
            </label>
            <p className={styles.help}>
              Somente anúncios disponíveis e publicados são entregues nessa
              integração. Nenhum dado de clientes ou financeiro é exposto.
            </p>
            <div className={styles.rowActions}>
              <button
                className={styles.secondary}
                onClick={() => {
                  setError("");
                  setSelected(company);
                }}
              >
                <Globe size={16} />
                Configurar site
              </button>
              <button
                className={styles.secondary}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${origin}/api/public/dealerships/${company.slug}/vehicles`,
                    );
                    setCopied(company.id);
                  } catch {
                    setError("Selecione e copie o endereço do catálogo.");
                  }
                }}
              >
                {copied === company.id ? (
                  <Check size={16} />
                ) : (
                  <Copy size={16} />
                )}
                Copiar integração
              </button>
            </div>
            <p className={styles.help} style={{ marginTop: 16 }}>
              Acesso inicial do proprietário: execute{" "}
              <code>npm run erp:bootstrap</code>, escolha o perfil 2 e selecione
              esta revenda. Cada conta operacional fica vinculada a uma revenda;
              contas de empresas diferentes usam e-mails distintos.
            </p>
          </section>
        ))}
      </div>
      {selected !== undefined && (
        <Modal
          title={selected ? "Configurar revenda" : "Nova revenda"}
          subtitle="Identidade do site e vínculo com o catálogo"
          onClose={() => {
            if (!busy) setSelected(undefined);
          }}
        >
          <form onSubmit={save}>
            <fieldset disabled={busy} className={styles.fieldset}>
              <div className={styles.fields}>
                <label>
                  Destaque do site no tema claro
                  <input
                    name="accentLight"
                    type="color"
                    defaultValue={
                      selected?.public_data.accentLight || "#a34c29"
                    }
                  />
                </label>
                <label>
                  Destaque do site no tema escuro
                  <input
                    name="accentDark"
                    type="color"
                    defaultValue={selected?.public_data.accentDark || "#e8b782"}
                  />
                </label>
                <label>
                  Nome da revenda
                  <input
                    name="name"
                    required
                    minLength={3}
                    maxLength={100}
                    defaultValue={selected?.name}
                  />
                </label>
                <label>
                  Identificador da integração
                  <input
                    name="slug"
                    required
                    minLength={3}
                    maxLength={70}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    readOnly={Boolean(selected)}
                    defaultValue={selected?.slug}
                  />
                  <small>Permanente. Exemplo: auto-exemplo.</small>
                </label>
                <label className={styles.full}>
                  Domínios do site
                  <input
                    name="domains"
                    defaultValue={selected?.domains
                      .filter(
                        (d) => !["localhost", "127.0.0.1"].includes(d.hostname),
                      )
                      .map((d) => d.hostname)
                      .join(", ")}
                  />
                  <small>
                    Sem https ou caminho. Separe por vírgulas. O domínio também
                    precisa ser configurado no provedor de hospedagem e no DNS.
                  </small>
                </label>
                <label>
                  WhatsApp (55 + DDD + número)
                  <input
                    name="whatsapp"
                    required
                    pattern="55[0-9]{10,11}"
                    inputMode="tel"
                    defaultValue={selected?.public_data.whatsapp}
                  />
                </label>
                <label>
                  Logo do site (URL HTTPS ou arquivo local)
                  <input
                    name="logoUrl"
                    defaultValue={selected?.public_data.logoUrl}
                  />
                </label>
                <label>
                  Facebook
                  <input
                    name="facebook"
                    type="url"
                    defaultValue={selected?.public_data.facebook}
                  />
                </label>
                <label>
                  Instagram
                  <input
                    name="instagram"
                    type="url"
                    defaultValue={selected?.public_data.instagram}
                  />
                </label>
                <label>
                  Nome do local
                  <input
                    name="locationName"
                    defaultValue={selected?.public_data.locationName}
                  />
                </label>
                <label>
                  Endereço público
                  <input
                    name="address"
                    defaultValue={selected?.public_data.address}
                  />
                </label>
                <label>
                  Link das rotas (HTTPS)
                  <input
                    name="mapsUrl"
                    type="url"
                    defaultValue={selected?.public_data.mapsUrl}
                  />
                </label>
                <label>
                  Endereço completo do site (HTTPS)
                  <input
                    name="siteUrl"
                    type="url"
                    defaultValue={selected?.public_data.siteUrl}
                  />
                </label>
              </div>
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
              <div className={styles.rowActions} style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => setSelected(undefined)}
                >
                  Cancelar
                </button>
                <button className={styles.primary} disabled={busy}>
                  {busy ? "Salvando…" : "Salvar revenda"}
                </button>
              </div>
            </fieldset>
          </form>
        </Modal>
      )}
    </>
  );
}

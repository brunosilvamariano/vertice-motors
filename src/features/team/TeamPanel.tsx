"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { roleLabels, type Member, type Role } from "@/features/admin/roles";
import styles from "@/features/admin/Admin.module.css";
type Staff = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};
type Invite = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "pending" | "ready" | "accepted" | "revoked";
  expires_at: string | null;
};
export function TeamPanel({ member }: { member: Member }) {
  const [data, setData] = useState<{ members: Staff[]; invitations: Invite[] }>(
      { members: [], invitations: [] },
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [link, setLink] = useState<{ url: string; id: string } | null>(null),
    [copied, setCopied] = useState(false);
  const refresh = useCallback(async () => {
    const response = await fetch("/api/team", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Não foi possível carregar a equipe.");
    setData(result);
  }, []);
  useEffect(() => {
    void refresh().catch((e) => setError(e.message));
  }, [refresh]);
  async function command(body: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    setCopied(false);
    try {
      const response = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (result.activationUrl)
        setLink({ url: result.activationUrl, id: result.id });
      else setLink(null);
      setNotice(
        result.pending
          ? "Solicitação enviada para aprovação do proprietário."
          : "Acesso atualizado com sucesso.",
      );
      await refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível concluir.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      values = new FormData(form);
    if (
      await command({
        action: "invite",
        name: values.get("name"),
        email: values.get("email"),
        role: values.get("role"),
      })
    )
      form.reset();
  }
  return (
    <>
      <p className={styles.notice}>
        <ShieldCheck size={20} />
        {member.role === "support"
          ? "Você administra os acessos da equipe. Dados de clientes, vendas, faturamento e financeiro não são disponibilizados ao seu perfil. A liberação de acesso financeiro depende do proprietário."
          : "Cada funcionário tem um login individual. Todos trabalham no mesmo estoque, com permissões próprias e histórico de autoria."}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className={styles.success} role="status">
          {notice}
        </p>
      )}
      {link && (
        <section className={styles.panel}>
          <h2>Link de ativação · uso único</h2>
          <p>
            Compartilhe somente com a pessoa convidada. Ela definirá a própria
            senha. O link vale por 48 horas e um novo convite invalida o
            anterior.
          </p>
          <label style={{ marginTop: 16 }}>
            Link do convite
            <input readOnly value={link.url} />
          </label>
          <button
            className={styles.secondary}
            style={{ marginTop: 12 }}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link.url);
                setCopied(true);
              } catch {
                setError(
                  "Não foi possível copiar. Selecione o link e copie manualmente.",
                );
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
            {copied ? "Copiado" : "Copiar link"}
          </button>
        </section>
      )}
      <section className={styles.panel}>
        <h2>Convidar funcionário</h2>
        <form onSubmit={invite}>
          <fieldset className={styles.fieldset} disabled={busy}>
            <div className={styles.fields}>
              <label>
                Nome completo
                <input name="name" required minLength={3} maxLength={160} />
              </label>
              <label>
                E-mail de acesso
                <input type="email" name="email" required maxLength={254} />
              </label>
              <label>
                Perfil
                <AdminSelect name="role">
                  <option value="sales">Vendedor</option>
                  <option value="finance">
                    Financeiro
                    {member.role === "support"
                      ? " · exige aprovação do dono"
                      : ""}
                  </option>
                </AdminSelect>
              </label>
            </div>
            <button
              className={styles.primary}
              style={{ marginTop: 18 }}
              disabled={busy}
            >
              <UserPlus size={17} />
              {busy ? "Preparando…" : "Criar convite"}
            </button>
          </fieldset>
        </form>
      </section>
      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <h2>Equipe cadastrada</h2>
          <button
            className={styles.smallButton}
            disabled={busy}
            onClick={() => refresh().catch((e) => setError(e.message))}
          >
            <RefreshCw size={15} />
            Atualizar equipe
          </button>
        </div>
        <div className={styles.teamList}>
          {data.members.map((person) => {
            const protectedAccount = ["owner", "support"].includes(person.role);
            return (
              <article className={styles.teamCard} key={person.id}>
                <div>
                  <strong>{person.name}</strong>
                  <p>{person.email}</p>
                  <span className={styles.badge}>
                    {roleLabels[person.role]}
                  </span>{" "}
                  <span
                    className={`${styles.badge} ${person.active ? styles.available : ""}`}
                  >
                    {person.active ? "Ativo" : "Inativo / aguardando ativação"}
                  </span>
                </div>
                {protectedAccount ? (
                  <small className={styles.help}>
                    Acesso inicial protegido
                  </small>
                ) : (
                  <div className={styles.rowActions}>
                    {member.role === "owner" && (
                      <AdminSelect
                        aria-label={`Perfil de ${person.name}`}
                        disabled={busy}
                        value={person.role}
                        onChange={(e) =>
                          command({
                            action: "member",
                            id: person.id,
                            active: person.active,
                            role: e.target.value,
                          })
                        }
                      >
                        <option value="sales">Vendedor</option>
                        <option value="finance">Financeiro</option>
                      </AdminSelect>
                    )}
                    <button
                      className={styles.secondary}
                      disabled={
                        busy ||
                        (!person.active &&
                          person.role === "finance" &&
                          member.role === "support")
                      }
                      onClick={() =>
                        command({
                          action: "member",
                          id: person.id,
                          role: person.role,
                          active: !person.active,
                        })
                      }
                    >
                      {person.active ? "Desativar acesso" : "Reativar acesso"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
      <section className={styles.panel}>
        <h2>Convites e aprovações</h2>
        {!data.invitations.length && <p>Nenhum convite criado.</p>}
        <div className={styles.teamList}>
          {data.invitations.map((invite) => (
            <article className={styles.teamCard} key={invite.id}>
              <div>
                <strong>{invite.name}</strong>
                <p>
                  {invite.email} · {roleLabels[invite.role]}
                </p>
                <span className={styles.badge}>
                  {invite.status === "ready" &&
                  invite.expires_at &&
                  new Date(invite.expires_at) < new Date()
                    ? "Expirado"
                    : {
                        pending: "Aguardando o proprietário",
                        ready: "Aguardando ativação",
                        accepted: "Ativado",
                        revoked: "Revogado",
                      }[invite.status]}
                </span>
              </div>
              {!["owner", "support"].includes(invite.role) &&
                ["ready", "pending"].includes(invite.status) && (
                  <div className={styles.rowActions}>
                    {invite.status === "pending" && member.role === "owner" && (
                      <button
                        disabled={busy}
                        className={styles.primary}
                        onClick={() =>
                          command({ action: "approve", id: invite.id })
                        }
                      >
                        Aprovar e gerar link
                      </button>
                    )}
                    {invite.status === "ready" &&
                      (invite.role === "sales" || member.role === "owner") && (
                        <button
                          disabled={busy}
                          className={styles.secondary}
                          onClick={() =>
                            command({ action: "reissue", id: invite.id })
                          }
                        >
                          Gerar novo link
                        </button>
                      )}
                    <button
                      disabled={busy}
                      className={styles.danger}
                      onClick={() =>
                        command({ action: "revoke", id: invite.id })
                      }
                    >
                      Revogar convite
                    </button>
                  </div>
                )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

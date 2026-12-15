"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import { Modal } from "@/features/admin/Forms";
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
  company_name?: string;
};
type Invite = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "pending" | "ready" | "accepted" | "revoked";
  expires_at: string | null;
  company?: { name: string } | null;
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
  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
    body: unknown;
  } | null>(null);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>(
    [],
  );
  useEffect(() => {
    if (member.role === "support")
      void fetch("/api/companies", { cache: "no-store" })
        .then((r) => r.json())
        .then((result) => setCompanies(result.companies || []))
        .catch(() => setError("Não foi possível carregar as revendas."));
  }, [member.role]);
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
          ? "Solicitação enviada ao proprietário. Somente ele receberá o link de ativação."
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
        ...(member.role === "support"
          ? { companyId: values.get("companyId") }
          : {}),
      })
    )
      form.reset();
  }
  return (
    <>
      <p className={styles.notice}>
        <ShieldCheck size={20} />
        {member.role === "support"
          ? "Você administra bloqueios e reativações de acesso. Nenhum dado de clientes ou financeiro é disponibilizado ao seu perfil. Links de ativação de funcionários são liberados apenas pelo proprietário."
          : "Convide os funcionários da sua revenda. Cada pessoa define sua própria senha. Bloqueios e reativações são responsabilidade do administrador de acessos."}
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
        <h2>
          {member.role === "support"
            ? "Solicitar convite ao proprietário"
            : "Convidar funcionário"}
        </h2>
        <form onSubmit={invite}>
          <fieldset className={styles.fieldset} disabled={busy}>
            <div className={styles.fields}>
              {member.role === "support" && (
                <label>
                  Revenda
                  <AdminSelect
                    name="companyId"
                    aria-label="Revenda do convite"
                    required
                  >
                    <option value="">Selecione a revenda</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </AdminSelect>
                </label>
              )}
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
                  <option value="finance">Financeiro</option>
                </AdminSelect>
              </label>
            </div>
            <button
              className={styles.primary}
              style={{ marginTop: 18 }}
              disabled={busy}
            >
              <UserPlus size={17} />
              {busy
                ? "Preparando…"
                : member.role === "support"
                  ? "Solicitar convite"
                  : "Criar convite"}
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
            const protectedAccount = person.role === "support";
            return (
              <article className={styles.teamCard} key={person.id}>
                <div>
                  <strong>{person.name}</strong>
                  <p>{person.email}</p>
                  {member.role === "support" && <p>{person.company_name}</p>}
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
                ) : member.role === "support" ? (
                  <div className={styles.rowActions}>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() =>
                        setConfirmation({
                          title: person.active
                            ? "Bloquear acesso"
                            : "Reativar acesso",
                          message: `${person.name} · ${roleLabels[person.role]}. ${person.active ? "Todas as sessões desta conta serão encerradas e novas entradas serão bloqueadas. Os dados da empresa serão preservados." : "A pessoa poderá entrar novamente com seu perfil atual."}`,
                          body: {
                            action: "member",
                            id: person.id,
                            role: person.role,
                            active: !person.active,
                          },
                        })
                      }
                    >
                      {person.active ? "Bloquear acesso" : "Reativar acesso"}
                    </button>
                  </div>
                ) : (
                  <small className={styles.help}>
                    Controle de acesso pelo administrador
                  </small>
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
                  {member.role === "support" && invite.company?.name
                    ? ` · ${invite.company.name}`
                    : ""}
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
                    {invite.status === "ready" && member.role === "owner" && (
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
                    {member.role === "support" && (
                      <button
                        disabled={busy}
                        className={styles.danger}
                        onClick={() =>
                          setConfirmation({
                            title: "Revogar convite",
                            message: `O link de ${invite.name} deixará de permitir a ativação.`,
                            body: { action: "revoke", id: invite.id },
                          })
                        }
                      >
                        Revogar convite
                      </button>
                    )}
                  </div>
                )}
            </article>
          ))}
        </div>
      </section>
      {confirmation && (
        <Modal
          title={confirmation.title}
          subtitle="Confirme a alteração de acesso"
          onClose={() => {
            if (!busy) setConfirmation(null);
          }}
        >
          <p>{confirmation.message}</p>
          <div className={styles.rowActions} style={{ marginTop: 24 }}>
            <button
              className={styles.secondary}
              disabled={busy}
              onClick={() => setConfirmation(null)}
            >
              Cancelar
            </button>
            <button
              className={styles.primary}
              disabled={busy}
              onClick={async () => {
                if (await command(confirmation.body)) setConfirmation(null);
              }}
            >
              {busy ? "Processando…" : "Confirmar alteração"}
            </button>
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}

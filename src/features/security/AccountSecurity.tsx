"use client";
import { useEffect, useState, type FormEvent } from "react";
import QRCode from "react-qr-code";
import { ShieldCheck, KeyRound } from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import styles from "@/features/admin/Admin.module.css";
import security from "./Security.module.css";

export function AccountSecurity() {
  const [enabled, setEnabled] = useState<boolean | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [setup, setSetup] = useState<{
      totpURI?: string;
      backupCodes: string[];
    } | null>(null),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    void fetch("/api/auth/get-session", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result?.user) throw new Error();
        setEnabled(Boolean(result.user.twoFactorEnabled));
      })
      .catch(() =>
        setError("Não foi possível conferir sua conta. Atualize a página."),
      );
  }, []);
  async function post(path: string, body: unknown) {
    const response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok)
      throw new Error(
        response.status === 429
          ? "Muitas tentativas. Aguarde alguns minutos."
          : "Não foi possível confirmar. Confira sua senha ou o código e tente novamente.",
      );
    return response.json();
  }
  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      values = new FormData(form);
    setBusy(true);
    setError("");
    setNotice("");
    setSaved(false);
    try {
      const action = String(values.get("action") || "enable");
      const result = await post(`two-factor/${action}`, {
        password: values.get("password"),
        ...(action === "enable" ? { method: "totp" } : {}),
      });
      form.reset();
      if (action === "disable") {
        setEnabled(false);
        setSetup(null);
        setNotice("Autenticação em duas etapas desativada na sua conta.");
      } else
        setSetup({
          ...(result.totpURI ? { totpURI: result.totpURI } : {}),
          backupCodes: result.backupCodes,
        });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      form.reset();
      setBusy(false);
    }
  }
  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      await post("two-factor/verify-totp", {
        code: new FormData(form).get("code"),
        trustDevice: false,
      });
      setEnabled(true);
      setSetup((previous) =>
        previous ? { backupCodes: previous.backupCodes } : null,
      );
      setNotice(
        "Autenticação em duas etapas ativada. Guarde os códigos de recuperação antes de concluir.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={`${styles.panel} ${security.account}`}>
      <span className={styles.iconBox}>
        <ShieldCheck size={24} />
      </span>
      <h2>Proteja sua conta</h2>
      <p>
        Além da senha, use um código temporário gerado no aplicativo
        autenticador do seu celular. A configuração é individual: ninguém da
        equipe recebe sua chave ou seus códigos.
      </p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className={styles.success}>
          {notice}
        </p>
      )}
      {enabled === null ? (
        <p>Conferindo proteção da conta…</p>
      ) : setup ? (
        <>
          {setup.totpURI && (
            <>
              <h3>1. Cadastre no seu autenticador</h3>
              <p>
                Escaneie o QR Code com o aplicativo autenticador. Ele é gerado
                aqui no navegador, sem serviços externos.
              </p>
              <div className={security.qr}>
                <QRCode value={setup.totpURI} size={192} />
              </div>
              <details>
                <summary>Não consigo escanear</summary>
                <label>
                  Chave para cadastro manual
                  <input
                    readOnly
                    value={
                      new URL(setup.totpURI).searchParams.get("secret") || ""
                    }
                  />
                </label>
              </details>
              <form onSubmit={verify}>
                <label>
                  2. Confirme o código do aplicativo
                  <input
                    name="code"
                    required
                    pattern="[0-9]{6}"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                  />
                </label>
                <button className={styles.primary} disabled={busy}>
                  {busy ? "Confirmando…" : "Ativar proteção"}
                </button>
              </form>
            </>
          )}
          <h3>Códigos de recuperação</h3>
          <p>
            Guarde em um local seguro fora deste navegador. Cada código permite
            recuperar a entrada uma única vez se você perder o celular. Não
            compartilhe com o administrador nem com o dono.
          </p>
          <div className={security.codes}>
            {setup.backupCodes.map((code) => (
              <code key={code}>{code}</code>
            ))}
          </div>
          {!setup.totpURI && (
            <>
              <label className={security.check}>
                <input
                  type="checkbox"
                  checked={saved}
                  onChange={(e) => setSaved(e.target.checked)}
                />
                Guardei os códigos em um local seguro.
              </label>
              <button
                className={styles.primary}
                disabled={!saved}
                onClick={() => {
                  setSetup(null);
                  setSaved(false);
                }}
              >
                Concluir
              </button>
            </>
          )}
          {setup.totpURI && (
            <button
              type="button"
              className={styles.secondary}
              disabled={busy}
              onClick={() => setSetup(null)}
            >
              Configurar depois
            </button>
          )}
        </>
      ) : (
        <>
          <p className={enabled ? styles.success : styles.notice}>
            {enabled
              ? "Autenticação em duas etapas ativa nesta conta."
              : "Autenticação em duas etapas ainda não ativada. Recomendamos configurar antes de operar com dados reais."}
          </p>
          <form onSubmit={prepare}>
            <label>
              Confirme sua senha
              <PasswordInput
                label="Sua senha"
                name="password"
                required
                autoComplete="current-password"
                maxLength={128}
                disabled={busy}
              />
            </label>
            <div className={security.actions}>
              <button className={styles.primary} disabled={busy}>
                <KeyRound size={17} />
                {busy
                  ? "Conferindo…"
                  : enabled
                    ? "Renovar códigos de recuperação"
                    : "Configurar autenticador"}
              </button>
            </div>
            <input
              type="hidden"
              name="action"
              defaultValue={enabled ? "generate-backup-codes" : "enable"}
            />
          </form>
          {enabled && (
            <details className={security.disable}>
              <summary>Desativar autenticação em duas etapas</summary>
              <p>
                Essa ação reduz a proteção da sua conta. Para trocar de celular,
                prefira transferir seu autenticador e manter os códigos de
                recuperação.
              </p>
              <form onSubmit={prepare}>
                <input type="hidden" name="action" value="disable" />
                <label>
                  Sua senha
                  <PasswordInput
                    label="Senha para desativar"
                    name="password"
                    required
                    autoComplete="current-password"
                    disabled={busy}
                  />
                </label>
                <label className={security.check}>
                  <input type="checkbox" required />
                  Confirmo a desativação na minha conta.
                </label>
                <button className={styles.danger} disabled={busy}>
                  Desativar proteção
                </button>
              </form>
            </details>
          )}
        </>
      )}
    </section>
  );
}

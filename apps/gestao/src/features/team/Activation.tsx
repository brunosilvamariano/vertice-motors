"use client";
import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ManagementLogo } from "@/components/ui/ManagementLogo";
import { roleLabels, type Role } from "@/features/admin/roles";
import styles from "@/features/admin/Admin.module.css";
export function Activation() {
  const [token, setToken] = useState(""),
    [person, setPerson] = useState<{
      name: string;
      email: string;
      role: Role;
    } | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  useEffect(() => {
    const token =
      new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
    setToken(token);
    if (!/^[a-f0-9]{64}$/.test(token)) {
      setError("Link incompleto. Solicite um novo convite ao responsável.");
      return;
    }
    let current = true;
    fetch("/api/activation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "inspect", token }),
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error);
        if (current) setPerson(body);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError("");
    if (values.get("password") !== values.get("confirm")) {
      setError("As senhas precisam ser iguais.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "accept",
          token,
          password: values.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setDone(true);
      setToken("");
      window.history.replaceState(null, "", "/admin/ativar");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ativar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.login}>
      <a href="https://www.clarideias.com.br/" className={styles.wordmark}>
        <ManagementLogo />
      </a>
      <section className={styles.loginCard}>
        <span className={styles.iconBox}>
          {done ? <ShieldCheck /> : <KeyRound />}
        </span>
        <h1>{done ? "Acesso ativado." : "Prepare seu acesso."}</h1>
        {done ? (
          <>
            <p>
              Sua senha foi definida. Entre para acessar as áreas permitidas ao
              seu perfil.
            </p>
            <a
              href="/admin/entrar"
              className={styles.primary}
              style={{ marginTop: 20 }}
            >
              Entrar no painel
            </a>
          </>
        ) : (
          <>
            {person && (
              <>
                <p>
                  <strong>{person.name}</strong>
                  <br />
                  {person.email}
                  <br />
                  {roleLabels[person.role]}
                </p>
                <form onSubmit={submit}>
                  <label>
                    Sua senha
                    <PasswordInput
                      label="Senha"
                      name="password"
                      required
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                      disabled={busy}
                    />
                  </label>
                  <label>
                    Repita sua senha
                    <PasswordInput
                      label="Confirmação da senha"
                      name="confirm"
                      required
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                      disabled={busy}
                    />
                  </label>
                  <small>
                    Use pelo menos 12 caracteres. Escolha uma senha exclusiva
                    para este acesso.
                  </small>
                  <button className={styles.primary} disabled={busy}>
                    {busy ? "Ativando…" : "Ativar meu acesso"}
                  </button>
                </form>
              </>
            )}
            {!person && !error && <p>Conferindo seu convite…</p>}
          </>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}

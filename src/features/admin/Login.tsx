"use client";
import { useState, type FormEvent } from "react";
import { LockKeyhole, ArrowRight } from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ManagementLogo } from "@/components/ui/ManagementLogo";
import styles from "./Admin.module.css";
export function Login({ configured }: { configured: boolean }) {
  const [pending, setPending] = useState(false),
    [challenge, setChallenge] = useState(false),
    [backup, setBackup] = useState(false),
    [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email")).trim().toLowerCase(),
          password: form.get("password"),
        }),
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos."
            : "Não foi possível entrar. Confira o e-mail e a senha.",
        );
        return;
      }
      const result = await response.json();
      if (result.twoFactorRedirect) {
        setChallenge(true);
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setPending(false);
    }
  }
  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        `/api/auth/two-factor/${backup ? "verify-backup-code" : "verify-totp"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: new FormData(event.currentTarget).get("code"),
            trustDevice: false,
          }),
        },
      );
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos."
            : "Não foi possível confirmar o código. Confira no aplicativo ou use um código de recuperação.",
        );
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className={styles.login}>
      <a href="https://www.clarideias.com.br/" className={styles.wordmark}>
        <ManagementLogo />
      </a>
      <div className={styles.loginCard}>
        <span className={styles.iconBox}>
          <LockKeyhole size={25} />
        </span>
        <p className={styles.kicker}>ÁREA RESTRITA</p>
        <h1>
          Seu negócio.
          <br />
          Sob controle.
        </h1>
        <p>
          Entre para gerenciar os veículos e acompanhar a operação da revenda.
        </p>
        {configured && challenge ? (
          <form onSubmit={verify}>
            <p>Confirme sua identidade para concluir a entrada.</p>
            <label>
              {backup ? "Código de recuperação" : "Código do autenticador"}
              <input
                key={backup ? "backup" : "totp"}
                name="code"
                required
                inputMode={backup ? "text" : "numeric"}
                autoComplete="one-time-code"
                maxLength={backup ? 100 : 6}
                pattern={backup ? undefined : "[0-9]{6}"}
              />
            </label>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <button className={styles.primary} disabled={pending}>
              {pending ? "Confirmando…" : "Confirmar entrada"}
              <ArrowRight size={18} />
            </button>
            <button
              type="button"
              className={styles.secondary}
              disabled={pending}
              onClick={() => {
                setBackup(!backup);
                setError("");
              }}
            >
              {backup
                ? "Usar aplicativo autenticador"
                : "Usar código de recuperação"}
            </button>
            <button
              type="button"
              className={styles.secondary}
              disabled={pending}
              onClick={() => {
                setChallenge(false);
                setBackup(false);
                setError("");
              }}
            >
              Voltar para entrada
            </button>
          </form>
        ) : configured ? (
          <form onSubmit={submit}>
            <label>
              E-mail
              <input
                type="email"
                name="email"
                required
                autoComplete="username"
                maxLength={254}
              />
            </label>
            <label>
              Senha
              <PasswordInput
                label="Senha"
                name="password"
                required
                autoComplete="current-password"
                maxLength={128}
              />
            </label>
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <button className={styles.primary} disabled={pending}>
              {pending ? "Entrando…" : "Acessar painel"}
              <ArrowRight size={18} />
            </button>
            <small>
              Precisa recuperar o acesso? Solicite ao administrador responsável.
            </small>
          </form>
        ) : (
          <p className={styles.notice}>
            O acesso ainda precisa ser configurado no servidor. Nenhum usuário
            ou senha padrão está habilitado.
          </p>
        )}
      </div>
      <a href="https://www.clarideias.com.br/" className={styles.backLink}>
        Conhecer a Clarideias Digital
      </a>
    </div>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { LockKeyhole, ArrowRight } from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { BrandLogo } from "@/components/ui/BrandLogo";
import styles from "./Admin.module.css";
export function Login({ configured }: { configured: boolean }) {
  const [pending, setPending] = useState(false),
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
      window.location.assign("/admin");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className={styles.login}>
      <a href="/" className={styles.wordmark}>
        <BrandLogo />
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
        {configured ? (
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
      <a href="/" className={styles.backLink}>
        Voltar para o site da Vértice
      </a>
    </div>
  );
}

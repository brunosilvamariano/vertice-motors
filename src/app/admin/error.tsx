"use client";
import styles from "@/features/admin/Admin.module.css";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.login}>
      <div className={styles.loginCard}>
        <h1>Painel temporariamente indisponível.</h1>
        <p>
          Confira a conexão e a configuração do banco com o responsável pelo
          sistema.
        </p>
        <button className={styles.primary} onClick={reset}>
          Tentar novamente
        </button>
        <a href="/">Voltar ao site</a>
      </div>
    </main>
  );
}

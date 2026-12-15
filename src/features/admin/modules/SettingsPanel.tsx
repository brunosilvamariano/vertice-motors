"use client";
import type { Dispatch, SetStateAction } from "react";

import type { AdminData } from "../types";

import styles from "../Admin.module.css";
const actionLabels: Record<string, string> = {
  "team.bootstrap_completed": "Acesso inicial criado pelo terminal",
  "vehicle.created": "Veículo cadastrado",
  "vehicle.updated": "Veículo atualizado",
  "operation.sale": "Venda registrada",
  "operation.expense": "Despesa registrada",
  "operation.sale_return": "Devolução de venda registrada",
  "operation.purchase_return": "Devolução ao fornecedor registrada",
  "payment.created": "Pagamento ou recebimento registrado",
  "payment.voided": "Lançamento incorreto anulado",
  "photo.created": "Foto adicionada",
  "photo.cover": "Capa do anúncio alterada",
  "photo.delete": "Foto removida",
  "settings.updated": "Parâmetros atualizados",
  "member.provisioned": "Acesso configurado pelo administrador",
  "customer.created": "Cliente cadastrado",
  "customer.updated": "Cadastro de cliente atualizado",
  "team.invite_requested": "Liberação financeira solicitada",
  "team.invited": "Funcionário convidado",
  "team.invite_approve": "Convite aprovado pelo proprietário",
  "team.invite_reissue": "Link de ativação renovado",
  "team.invite_revoke": "Convite revogado",
  "team.member_updated": "Acesso do funcionário atualizado",
  "team.invite_accepted": "Acesso ativado pelo titular",
  "team.bootstrap_invited": "Convite inicial gerado pelo terminal",
};
export function SettingsPanel({
  stockMin,
  setStockMin,
  save,
  setError,
  data,
}: {
  stockMin: number;
  setStockMin: Dispatch<SetStateAction<number>>;
  save: (resource: string, body: unknown) => Promise<unknown>;
  setError: Dispatch<SetStateAction<string>>;
  data: AdminData;
}) {
  return (
    <>
      <section className={styles.panel}>
        <h2>Alerta de reposição</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await save("settings", { stockMin });
            } catch (e) {
              setError(e instanceof Error ? e.message : "Falha ao salvar.");
            }
          }}
          className={styles.filters}
        >
          <label>
            Quantidade mínima de disponíveis
            <input
              type="number"
              min="0"
              max="10000"
              required
              value={stockMin}
              onChange={(e) => setStockMin(Number(e.target.value))}
            />
          </label>
          <button className={styles.primary}>Salvar limite</button>
        </form>
        <p className={styles.help}>
          O aviso aparece quando a quantidade disponível é igual ou inferior ao
          limite.
        </p>
      </section>
      <section className={styles.panel}>
        <h2>Acessos e recuperação</h2>
        <p>
          Use a seção Equipe e permissões para convidar funcionários, definir o
          perfil e desativar acessos. O titular define a própria senha por um
          convite de uso único. Os acessos iniciais do proprietário e do
          administrador de acessos são preparados pelo terminal. Cada pessoa
          deve ter seu próprio login.
        </p>
      </section>
      <section className={styles.panel}>
        <h2>Histórico de alterações</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Quando</th>
                <th>Responsável</th>
                <th>Ação</th>
                <th>Referência</th>
              </tr>
            </thead>
            <tbody>
              {data.audits.map((a) => (
                <tr key={a.id}>
                  <td>
                    {new Intl.DateTimeFormat("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(new Date(a.created_at))}
                  </td>
                  <td>{a.name}</td>
                  <td>
                    {actionLabels[a.action] || "Alteração administrativa"}
                  </td>
                  <td className={styles.audit}>{a.entity_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.help}>
          Últimas 100 alterações. O histórico completo permanece no banco de
          dados.
        </p>
      </section>
    </>
  );
}

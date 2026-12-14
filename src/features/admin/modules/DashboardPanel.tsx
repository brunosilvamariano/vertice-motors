"use client";
import type { ReactNode } from "react";
import {
  Boxes,
  CarFront,
  CircleDollarSign,
  Receipt,
  TriangleAlert,
} from "lucide-react";
import { money } from "../domain";
import type { AdminData, Tab } from "../types";
import type { report } from "../reports";
import { Metric, dateLabel } from "../ui";
import styles from "../Admin.module.css";
export function DashboardPanel({
  available,
  data,
  financial,
  period,
  stats,
  editStock,
  navigate,
}: {
  available: number;
  data: AdminData;
  financial: boolean;
  period: ReactNode;
  stats: ReturnType<typeof report>;
  editStock: boolean;
  navigate: (tab: Tab) => void;
}) {
  return (
    <>
      {available <= data.settings.stock_min && (
        <div className={styles.notice}>
          <TriangleAlert size={19} />
          <span>
            <strong>Atenção à reposição.</strong> Há {available}{" "}
            {available === 1 ? "veículo disponível" : "veículos disponíveis"}. O
            limite de alerta é {data.settings.stock_min}; reservados e veículos
            em preparação não entram nessa contagem.
          </span>
        </div>
      )}
      {financial && period}
      <div className={styles.cards}>
        <Metric
          label="Disponíveis"
          value={available}
          detail={`${data.vehicles.filter((v) => v.status === "reserved").length} reservados · ${data.vehicles.filter((v) => v.status === "preparation").length} em preparação`}
          icon={CarFront}
        />
        <Metric
          label="Unidades em estoque"
          value={stats.stock.length}
          detail="Inclui preparação e reservas"
          icon={Boxes}
        />
        {financial && (
          <>
            <Metric
              label="Capital em estoque"
              value={money(stats.stockCost)}
              detail="Aquisição + despesas diretas registradas"
              icon={CircleDollarSign}
            />
            <Metric
              label="Vendas ativas no período"
              value={stats.activeSales.length}
              detail="Exclui vendas com devolução integral"
              icon={Receipt}
            />
          </>
        )}
      </div>
      {financial && (
        <div className={styles.grid}>
          <section className={styles.panel}>
            <h2>Fluxo de caixa do período</h2>
            <ul className={styles.list}>
              <li>
                <span>Recebimentos registrados</span>
                <strong>{money(stats.cash.in)}</strong>
              </li>
              <li>
                <span>Pagamentos registrados</span>
                <strong>{money(stats.cash.out)}</strong>
              </li>
              <li>
                <span>
                  Movimentação líquida
                  <small>Não representa o saldo bancário da empresa.</small>
                </span>
                <strong>{money(stats.cash.in - stats.cash.out)}</strong>
              </li>
            </ul>
          </section>
          <section className={styles.panel}>
            <h2>Próximos compromissos</h2>
            {stats.pending.length ? (
              <ul className={styles.list}>
                {stats.pending.slice(0, 5).map((e) => (
                  <li key={e.id}>
                    <span>
                      {
                        data.operations.find((o) => o.id === e.operation_id)
                          ?.party
                      }
                      <small>
                        {e.direction === "in" ? "A receber" : "A pagar"} ·{" "}
                        {dateLabel(e.due)}
                      </small>
                    </span>
                    <strong>{money(Number(e.amount) - Number(e.paid))}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Nenhuma conta pendente.</p>
            )}
            <button
              className={styles.smallButton}
              onClick={() => navigate("finance")}
              style={{ marginTop: 15 }}
            >
              Abrir financeiro
            </button>
          </section>
        </div>
      )}
      <section className={styles.panel}>
        <h2>Comece pelo veículo</h2>
        <p>
          Cadastre a aquisição, adicione as fotos e publique o anúncio. Compras,
          vendas e custos permanecem vinculados à unidade para facilitar a
          conferência.
        </p>
        {editStock && (
          <button
            className={styles.secondary}
            style={{ marginTop: 18 }}
            onClick={() => navigate("stock")}
          >
            Gerenciar estoque
            <CarFront size={17} />
          </button>
        )}
      </section>
    </>
  );
}

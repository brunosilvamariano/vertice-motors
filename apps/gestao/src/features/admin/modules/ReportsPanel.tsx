"use client";
import type { ReactNode } from "react";
import {
  Download,
  Receipt,
  ShoppingBag,
  Wallet,
  BarChart3,
} from "lucide-react";
import { money } from "../domain";
import type { AdminData } from "../types";
import type { report } from "../reports";
import { Metric, Empty, dateLabel, vehicleName } from "../ui";
import styles from "../Admin.module.css";
export function ReportsPanel({
  period,
  stats,
  download,
  data,
}: {
  period: ReactNode;
  stats: ReturnType<typeof report>;
  download: (rows: (string | number)[][]) => void;
  data: AdminData;
}) {
  return (
    <>
      {period}
      <p className={styles.reportNote}>
        Critério: vendas do período que continuam ativas, sem devolução
        integral. Margem por veículo = venda − aquisição − todas as despesas
        diretas registradas para a unidade. Custos diretos podem ter ocorrido
        fora do período. A margem não representa lucro líquido contábil. Caixa
        considera as datas dos pagamentos; não inclui saldo inicial bancário.
      </p>
      <div className={styles.cards}>
        <Metric
          label="Vendas ativas"
          value={stats.activeSales.length}
          detail="Operações do período sem devolução"
          icon={Receipt}
        />
        <Metric
          label="Margem dos veículos"
          value={money(stats.margin)}
          detail="Antes das despesas gerais da empresa"
          icon={BarChart3}
        />
        <Metric
          label="Despesas gerais"
          value={money(stats.overhead)}
          detail="Lançadas no período, sem vínculo com veículo"
          icon={ShoppingBag}
        />
        <Metric
          label="Movimentação de caixa"
          value={money(stats.cash.in - stats.cash.out)}
          detail="Recebimentos menos pagamentos do período"
          icon={Wallet}
        />
      </div>
      <div className={styles.toolbar}>
        <h2>Composição por veículo</h2>
        <button
          className={styles.secondary}
          onClick={() =>
            download([
              [
                "Veículo",
                "Data da venda",
                "Venda R$",
                "Custo direto total R$",
                "Margem R$",
              ],
              ...stats.margins.map((m) => [
                vehicleName(
                  data.vehicles.find((v) => v.id === m.operation.vehicle_id),
                ),
                m.operation.date,
                (Number(m.operation.amount) / 100).toFixed(2),
                (m.cost / 100).toFixed(2),
                (m.margin / 100).toFixed(2),
              ]),
            ])
          }
        >
          <Download size={16} />
          Exportar relatório
        </button>
      </div>
      {stats.margins.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Venda</th>
                <th>Aquisição + custos diretos</th>
                <th>Margem</th>
              </tr>
            </thead>
            <tbody>
              {stats.margins.map((m) => (
                <tr key={m.operation.id}>
                  <td>
                    <strong>
                      {vehicleName(
                        data.vehicles.find(
                          (v) => v.id === m.operation.vehicle_id,
                        ),
                      )}
                    </strong>
                    <small>{dateLabel(m.operation.date)}</small>
                  </td>
                  <td>{money(m.operation.amount)}</td>
                  <td>{money(m.cost)}</td>
                  <td className={styles.amount}>{money(m.margin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="Sem vendas ativas no período"
          text="Escolha outro período ou registre as operações para acompanhar os resultados."
        />
      )}
    </>
  );
}

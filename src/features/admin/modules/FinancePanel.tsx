"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import type { Dispatch, SetStateAction, ReactNode } from "react";
import { CircleDollarSign, Receipt, TriangleAlert, Wallet } from "lucide-react";
import { kinds, money, today } from "../domain";
import type { AdminData, Entry, AdminDialog } from "../types";
import type { report } from "../reports";
import { Metric, Empty, dateLabel } from "../ui";
import styles from "../Admin.module.css";
export function FinancePanel({
  stats,
  data,
  query,
  setQuery,
  setPage,
  direction,
  setDirection,
  entryStatus,
  setEntryStatus,
  accounts,
  page,
  setDialog,
  pager,
}: {
  stats: ReturnType<typeof report>;
  data: AdminData;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  setPage: Dispatch<SetStateAction<number>>;
  direction: string;
  setDirection: Dispatch<SetStateAction<string>>;
  entryStatus: string;
  setEntryStatus: Dispatch<SetStateAction<string>>;
  accounts: Entry[];
  page: number;
  setDialog: Dispatch<SetStateAction<AdminDialog | null>>;
  pager: (count: number) => ReactNode;
}) {
  return (
    <>
      <div className={styles.cards}>
        <Metric
          label="A receber"
          value={money(
            stats.pending
              .filter((e) => e.direction === "in")
              .reduce((s, e) => s + Number(e.amount) - Number(e.paid), 0),
          )}
          detail="Todas as contas em aberto"
          icon={Wallet}
        />
        <Metric
          label="A pagar"
          value={money(
            stats.pending
              .filter((e) => e.direction === "out")
              .reduce((s, e) => s + Number(e.amount) - Number(e.paid), 0),
          )}
          detail="Todas as contas em aberto"
          icon={Receipt}
        />
        <Metric
          label="Contas vencidas"
          value={stats.pending.filter((e) => e.due < today()).length}
          detail="Com saldo pendente até ontem"
          icon={TriangleAlert}
        />
        <Metric
          label="Pagamentos registrados"
          value={data.payments.length}
          detail="Histórico de registros manuais"
          icon={CircleDollarSign}
        />
      </div>
      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Buscar beneficiário ou descrição…"
          aria-label="Buscar contas"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <AdminSelect
          aria-label="Tipo de conta"
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Pagar e receber</option>
          <option value="in">A receber</option>
          <option value="out">A pagar</option>
        </AdminSelect>
        <AdminSelect
          aria-label="Situação da conta"
          value={entryStatus}
          onChange={(e) => {
            setEntryStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="pending">Pendentes</option>
          <option value="paid">Quitadas</option>
          <option value="cancelled">Canceladas</option>
          <option value="all">Todas</option>
        </AdminSelect>
      </div>
      {accounts.length ? (
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.financeTable}`}>
            <thead>
              <tr>
                <th>Conta / beneficiário</th>
                <th>Vencimento</th>
                <th>Valor</th>
                <th>Registrado</th>
                <th>Saldo pendente</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {accounts.slice((page - 1) * 30, page * 30).map((e) => {
                const op = data.operations.find((o) => o.id === e.operation_id);
                return (
                  <tr key={e.id}>
                    <td>
                      <strong>{op?.party}</strong>
                      <small>
                        {e.direction === "in" ? "A receber" : "A pagar"} ·{" "}
                        {op ? kinds[op.kind] : ""}
                        {e.cancelled ? " · Cancelada" : ""}
                      </small>
                    </td>
                    <td>
                      {dateLabel(e.due)}
                      {!e.cancelled &&
                        Number(e.amount) > Number(e.paid) &&
                        e.due < today() && (
                          <small style={{ color: "#9c321d" }}>Vencida</small>
                        )}
                    </td>
                    <td>{money(e.amount)}</td>
                    <td>{money(e.paid)}</td>
                    <td className={styles.amount}>
                      {e.cancelled
                        ? "Cancelado"
                        : money(Number(e.amount) - Number(e.paid))}
                    </td>
                    <td>
                      {!e.cancelled && Number(e.amount) > Number(e.paid) && (
                        <button
                          className={styles.smallButton}
                          onClick={() =>
                            setDialog({ type: "payment", entry: e })
                          }
                        >
                          {e.direction === "in"
                            ? "Registrar recebimento"
                            : "Registrar pagamento"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="Nenhuma conta nesta seleção"
          text="As compras, vendas, despesas e devoluções geram suas contas automaticamente."
        />
      )}
      {pager(accounts.length)}
      <section className={styles.panel} style={{ marginTop: 26 }}>
        <h2>Últimos pagamentos e recebimentos</h2>
        {data.payments.length ? (
          <ul className={styles.list}>
            {data.payments.slice(0, 10).map((p) => {
              const entry = data.entries.find((e) => e.id === p.entry_id);
              const op = data.operations.find(
                (o) => o.id === entry?.operation_id,
              );
              return (
                <li key={p.id}>
                  <span>
                    {op?.party}
                    <small>
                      {dateLabel(p.date)} · {p.method} ·{" "}
                      {entry?.direction === "in" ? "Recebimento" : "Pagamento"}
                    </small>
                  </span>
                  <div>
                    <strong>{money(p.amount)}</strong>
                    {p.voided ? (
                      <small>Anulado · {p.void_reason}</small>
                    ) : (
                      <button
                        className={styles.smallButton}
                        onClick={() => setDialog({ type: "void", id: p.id })}
                      >
                        Corrigir registro
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>Ainda não há pagamentos registrados.</p>
        )}
      </section>
    </>
  );
}

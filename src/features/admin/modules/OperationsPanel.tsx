"use client";
import type { Dispatch, SetStateAction, ReactNode } from "react";
import { Download, RotateCcw } from "lucide-react";
import { kinds } from "../domain";
import type { AdminData, Operation, Tab, AdminDialog } from "../types";

import { vehicleName } from "../ui";
import styles from "../Admin.module.css";
export function OperationsPanel({
  tab,
  setDialog,
  query,
  setQuery,
  setPage,
  download,
  operations,
  data,
  renderOperations,
  pager,
}: {
  tab: Tab;
  setDialog: Dispatch<SetStateAction<AdminDialog | null>>;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  setPage: Dispatch<SetStateAction<number>>;
  download: (rows: (string | number)[][]) => void;
  operations: Operation[];
  data: AdminData;
  renderOperations: (items: Operation[]) => ReactNode;
  pager: (count: number) => ReactNode;
}) {
  return (
    <>
      {tab === "returns" && (
        <div className={styles.toolbar}>
          <button
            className={styles.secondary}
            onClick={() =>
              setDialog({ type: "operation", kind: "sale_return" })
            }
          >
            Devolução de venda
            <RotateCcw size={16} />
          </button>
          <button
            className={styles.secondary}
            onClick={() =>
              setDialog({ type: "operation", kind: "purchase_return" })
            }
          >
            Devolução ao fornecedor
            <RotateCcw size={16} />
          </button>
        </div>
      )}
      <div className={styles.toolbar}>
        <input
          type="search"
          aria-label="Buscar operações"
          placeholder="Buscar cliente, fornecedor ou veículo…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <button
          className={styles.secondary}
          onClick={() =>
            download([
              [
                "Tipo",
                "Data",
                "Cliente / fornecedor",
                "Veículo",
                "Valor R$",
                "Descrição",
              ],
              ...operations.map((o) => [
                kinds[o.kind],
                o.date,
                o.party,
                vehicleName(data.vehicles.find((v) => v.id === o.vehicle_id)),
                (Number(o.amount) / 100).toFixed(2),
                o.note,
              ]),
            ])
          }
        >
          <Download size={16} />
          Exportar CSV
        </button>
      </div>
      {renderOperations(operations)}
      {pager(operations.length)}
    </>
  );
}

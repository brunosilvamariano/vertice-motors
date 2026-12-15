"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import type { Dispatch, SetStateAction, ReactNode } from "react";
import { CarFront, ImagePlus } from "lucide-react";
import { money, statuses } from "../domain";
import type { AdminVehicle, AdminDialog } from "../types";

import { Empty, vehicleName } from "../ui";
import styles from "../Admin.module.css";
export function StockPanel({
  vehicles,
  query,
  status,
  page,
  setQuery,
  setStatus,
  setPage,
  editStock,
  setDialog,
  pager,
}: {
  vehicles: AdminVehicle[];
  query: string;
  status: string;
  page: number;
  setQuery: Dispatch<SetStateAction<string>>;
  setStatus: Dispatch<SetStateAction<string>>;
  setPage: Dispatch<SetStateAction<number>>;
  editStock: boolean;
  setDialog: Dispatch<SetStateAction<AdminDialog | null>>;
  pager: (count: number) => ReactNode;
}) {
  return (
    <>
      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Buscar veículo ou código…"
          aria-label="Buscar no estoque"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <AdminSelect
          aria-label="Filtrar situação do estoque"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Todas as situações</option>
          {Object.entries(statuses).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </AdminSelect>
      </div>
      {vehicles.length ? (
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.stockTable}`}>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Preço anunciado</th>
                <th>Estoque</th>
                <th>Anúncio</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.slice((page - 1) * 30, page * 30).map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className={styles.vehicleCell}>
                      {v.photos[0] ? (
                        <img src={`/api/media/${v.photos[0].id}`} alt="" />
                      ) : (
                        <span className={styles.vehiclePlaceholder}>
                          <CarFront size={23} />
                        </span>
                      )}
                      <div>
                        <strong>{vehicleName(v)}</strong>
                        <small>
                          {v.data.version} ·{" "}
                          {v.internal.plate || v.id.slice(0, 8)}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className={styles.amount}>{money(v.price)}</td>
                  <td>
                    <span
                      className={`${styles.badge} ${styles[v.status] || ""}`}
                    >
                      {statuses[v.status]}
                    </span>
                  </td>
                  <td>
                    {v.published && v.status === "available" ? (
                      <a
                        href={`/veiculos/${v.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Publicado ↗
                      </a>
                    ) : (
                      "Fora do site"
                    )}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      {editStock &&
                        !["sold", "returned"].includes(v.status) && (
                          <>
                            <button
                              className={styles.smallButton}
                              onClick={() =>
                                setDialog({ type: "vehicle", vehicle: v })
                              }
                            >
                              Editar
                            </button>
                            <button
                              className={styles.smallButton}
                              onClick={() =>
                                setDialog({ type: "photos", id: v.id })
                              }
                            >
                              <ImagePlus size={15} />
                              Fotos ({v.photos.length})
                            </button>
                          </>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="Seu estoque começa aqui"
          text="Cadastre cada veículo com seu custo de aquisição. Depois, adicione as fotos e publique o anúncio."
        />
      )}
      {pager(vehicles.length)}
    </>
  );
}

"use client";
import { useState } from "react";
import { Plus, UserRound } from "lucide-react";
import type { AdminData } from "@/features/admin/types";
import { kinds, money } from "@/features/admin/domain";
import { dateLabel, vehicleName } from "@/features/admin/ui";
import type { Customer } from "./validation";
import styles from "@/features/admin/Admin.module.css";
const phone = (value: string) =>
  value.length === 11
    ? `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`
    : `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6)}`;
export function CustomersPanel({
  data,
  onEdit,
}: {
  data: AdminData;
  onEdit: (customer?: Customer) => void;
}) {
  const [query, setQuery] = useState(""),
    [archived, setArchived] = useState(false),
    [page, setPage] = useState(1);
  const customers = data.customers.filter(
    (c) =>
      (archived || !c.archived) &&
      `${c.name} ${c.phone} ${c.document || ""} ${c.email}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className={styles.toolbar}>
        <input
          type="search"
          aria-label="Buscar cliente"
          placeholder="Nome, telefone, e-mail ou documento…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
        <button className={styles.primary} onClick={() => onEdit()}>
          <Plus size={17} />
          Cadastrar cliente
        </button>
      </div>
      <label className={styles.check} style={{ marginBottom: 20 }}>
        <input
          type="checkbox"
          checked={archived}
          onChange={(e) => {
            setArchived(e.target.checked);
            setPage(1);
          }}
        />
        Incluir clientes arquivados
      </label>
      {!customers.length ? (
        <section className={styles.empty}>
          <UserRound size={30} />
          <h2>Nenhum cliente nesta seleção.</h2>
          <p>
            Cadastre o cliente antes de registrar a venda. O histórico ficará
            vinculado a ele.
          </p>
        </section>
      ) : (
        <div className={styles.customerList}>
          {customers.slice((page - 1) * 20, page * 20).map((customer) => {
            const operations = data.operations.filter(
              (o) => o.customer_id === customer.id,
            );
            return (
              <article key={customer.id} className={styles.panel}>
                <div className={styles.toolbar}>
                  <div>
                    <h2 style={{ marginBottom: 4 }}>{customer.name}</h2>
                    <span className={styles.badge}>
                      {customer.person_type === "company"
                        ? "Pessoa jurídica"
                        : "Pessoa física"}
                      {customer.archived ? " · Arquivado" : ""}
                    </span>
                  </div>
                  <button
                    className={styles.secondary}
                    onClick={() => onEdit(customer)}
                  >
                    Editar cadastro
                  </button>
                </div>
                <div className={styles.fields}>
                  <p>
                    <strong>Contato</strong>
                    <br />
                    {phone(customer.phone)}
                    {customer.email && (
                      <>
                        <br />
                        {customer.email}
                      </>
                    )}
                  </p>
                  <p>
                    <strong>Documento</strong>
                    <br />
                    {customer.document || "Não informado"}
                  </p>
                  {customer.address.street && (
                    <p className={styles.full}>
                      <strong>Endereço</strong>
                      <br />
                      {[
                        customer.address.street,
                        customer.address.number,
                        customer.address.complement,
                        customer.address.neighborhood,
                        customer.address.city,
                        customer.address.state,
                        customer.address.postalCode,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <details className={styles.customerHistory}>
                  <summary>
                    Histórico de negociações ({operations.length})
                  </summary>
                  {operations.length ? (
                    <ul className={styles.list}>
                      {operations.map((op) => (
                        <li key={op.id}>
                          <div>
                            <strong>
                              {kinds[op.kind]} ·{" "}
                              {vehicleName(
                                data.vehicles.find(
                                  (v) => v.id === op.vehicle_id,
                                ),
                              )}
                            </strong>
                            <small>
                              {dateLabel(op.date)} ·{" "}
                              {data.operations.some(
                                (r) => r.parent_id === op.id,
                              )
                                ? "Devolvida"
                                : "Registrada"}
                            </small>
                            {op.customer_snapshot && (
                              <details>
                                <summary>
                                  Dados registrados na negociação
                                </summary>
                                <p>
                                  {op.customer_snapshot.name}
                                  <br />
                                  {phone(op.customer_snapshot.phone)}
                                  <br />
                                  {op.customer_snapshot.email}
                                  <br />
                                  {op.customer_snapshot.document ||
                                    "Documento não informado"}
                                </p>
                              </details>
                            )}
                          </div>
                          <strong>{money(op.amount)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.help}>
                      Nenhuma compra vinculada. Vendas antigas sem cadastro
                      estruturado permanecem no histórico de vendas.
                    </p>
                  )}
                </details>
              </article>
            );
          })}
        </div>
      )}
      <div className={styles.pagination}>
        <span>
          {customers.length} clientes · página {page}
        </span>
        <button
          className={styles.smallButton}
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Anterior
        </button>
        <button
          className={styles.smallButton}
          disabled={page * 20 >= customers.length}
          onClick={() => setPage(page + 1)}
        >
          Próxima
        </button>
      </div>
    </>
  );
}

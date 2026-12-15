"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import { maskPhone } from "@clarideias/compartilhado/phone";
import { useRef } from "react";
import { Field, Form } from "@/features/admin/Forms";
import type { Customer } from "./validation";
import styles from "@/features/admin/Admin.module.css";
export function CustomerForm({
  customer,
  onSave,
  onClose,
}: {
  customer?: Customer;
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  const requestId = useRef(crypto.randomUUID());
  return (
    <Form
      onClose={onClose}
      onSave={async (form) => {
        const value = (key: string) => String(form.get(key) || "").trim();
        await onSave({
          id: customer?.id,
          revision: customer?.revision,
          requestId: requestId.current,
          name: value("name"),
          personType: value("personType"),
          document: value("document"),
          phone: value("phone"),
          email: value("email"),
          note: value("note"),
          archived: form.get("archived") === "on",
          address: Object.fromEntries(
            [
              "postalCode",
              "street",
              "number",
              "complement",
              "neighborhood",
              "city",
              "state",
            ].map((k) => [k, value(k)]),
          ),
        });
      }}
    >
      <p className={styles.notice}>
        Cadastro interno da revenda. Documento e endereço são opcionais:
        preencha conforme a necessidade da negociação. Esses dados não aparecem
        nos anúncios.
      </p>
      <div className={styles.fields}>
        <Field
          label="Nome completo / razão social"
          name="name"
          value={customer?.name}
        />
        <label>
          Tipo de cliente
          <AdminSelect
            name="personType"
            defaultValue={customer?.person_type || "individual"}
          >
            <option value="individual">Pessoa física</option>
            <option value="company">Pessoa jurídica</option>
          </AdminSelect>
        </label>
        <Field
          label="CPF / CNPJ (opcional)"
          name="document"
          value={customer?.document || ""}
          required={false}
        />
        <label>
          Telefone com DDD
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel-national"
            defaultValue={maskPhone(customer?.phone || "")}
            placeholder="(47) 99999-9999"
            onChange={(e) => {
              e.currentTarget.value = maskPhone(e.currentTarget.value);
            }}
          />
        </label>
        <Field
          label="E-mail (opcional)"
          name="email"
          type="email"
          value={customer?.email}
          required={false}
        />
      </div>
      <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
        <legend>Endereço</legend>
        <div className={styles.fields}>
          <Field
            label="CEP"
            name="postalCode"
            value={customer?.address.postalCode}
            required={false}
          />
          <Field
            label="Rua / avenida"
            name="street"
            value={customer?.address.street}
            required={false}
          />
          <Field
            label="Número"
            name="number"
            value={customer?.address.number}
            required={false}
          />
          <Field
            label="Complemento"
            name="complement"
            value={customer?.address.complement}
            required={false}
          />
          <Field
            label="Bairro"
            name="neighborhood"
            value={customer?.address.neighborhood}
            required={false}
          />
          <Field
            label="Cidade"
            name="city"
            value={customer?.address.city}
            required={false}
          />
          <label>
            Estado
            <AdminSelect
              name="state"
              defaultValue={customer?.address.state || ""}
            >
              <option value="">Não informado</option>
              {[
                "AC",
                "AL",
                "AP",
                "AM",
                "BA",
                "CE",
                "DF",
                "ES",
                "GO",
                "MA",
                "MT",
                "MS",
                "MG",
                "PA",
                "PB",
                "PR",
                "PE",
                "PI",
                "RJ",
                "RN",
                "RS",
                "RO",
                "RR",
                "SC",
                "SP",
                "SE",
                "TO",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </AdminSelect>
          </label>
          <label className={styles.full}>
            Observações internas
            <textarea
              name="note"
              defaultValue={customer?.note}
              maxLength={2000}
            />
          </label>
          {customer && (
            <label className={styles.check}>
              <input
                type="checkbox"
                name="archived"
                defaultChecked={customer.archived}
              />
              Arquivar cliente · mantém histórico e impede novas vendas
            </label>
          )}
        </div>
      </fieldset>
    </Form>
  );
}

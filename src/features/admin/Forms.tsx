"use client";
import { AdminSelect } from "@/components/ui/AdminSelect";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Plus, Trash2, X } from "lucide-react";
import { cents, money, today } from "./domain";
import type { AdminData, AdminVehicle, Entry, Operation } from "./types";
import styles from "./Admin.module.css";
export function Modal({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const focus = document.activeElement as HTMLElement;
    ref.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      focus?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.modal}
      aria-labelledby="admin-dialog-title"
      onCancel={onClose}
    >
      <div className={styles.modalHeader}>
        <div>
          <h2 id="admin-dialog-title">{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar janela">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Field({
  label,
  name,
  value = "",
  type = "text",
  required = true,
  ...props
}: {
  label: string;
  name: string;
  value?: string | number;
  type?: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string;
  readOnly?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        maxLength={type === "text" ? 160 : undefined}
        {...props}
      />
    </label>
  );
}
export function Form({
  children,
  onSave,
  onClose,
}: {
  children: ReactNode;
  onSave: (form: FormData) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave(new FormData(event.currentTarget));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={busy} className={styles.fieldset}>
        {children}
      </fieldset>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.formFoot}>
        <button
          type="button"
          className={styles.secondary}
          onClick={onClose}
          disabled={busy}
        >
          Cancelar
        </button>
        <button className={styles.primary} disabled={busy}>
          {busy ? "Salvando…" : "Salvar registro"}
        </button>
      </div>
    </form>
  );
}
const numeric = (form: FormData, name: string) => Number(form.get(name));
const string = (form: FormData, name: string) => String(form.get(name) || "");
export function VehicleForm({
  vehicle,
  onSave,
  onClose,
}: {
  vehicle?: AdminVehicle;
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  const requestId = useRef(crypto.randomUUID());
  const v = vehicle?.data;
  return (
    <Form
      onClose={onClose}
      onSave={async (form) => {
        const brand = string(form, "brand"),
          model = string(form, "model"),
          year = numeric(form, "year");
        const slug =
          vehicle?.slug ||
          `${brand}-${model}-${year}-${crypto.randomUUID().slice(0, 8)}`
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
        await onSave({
          requestId: requestId.current,
          internal: {
            plate: string(form, "plate")
              .replace(/[^a-zA-Z0-9]/g, "")
              .toUpperCase(),
            vin: string(form, "vin"),
            note: string(form, "internalNote"),
          },
          id: vehicle?.id,
          revision: vehicle?.revision,
          slug,
          brand,
          model,
          year,
          version: string(form, "version"),
          price: cents(string(form, "price")),
          km: numeric(form, "km"),
          transmission: string(form, "transmission"),
          fuel: string(form, "fuel"),
          color: string(form, "color"),
          power: string(form, "power"),
          category: string(form, "category"),
          badge: string(form, "badge"),
          status: string(form, "status"),
          published: form.get("published") === "on",
          features: Object.fromEntries(
            ["comfort", "safety", "technology"].map((k) => [
              k,
              string(form, k)
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            ]),
          ),
          ...(!vehicle
            ? {
                purchase: {
                  amount: cents(string(form, "cost")),
                  party: string(form, "supplier"),
                  date: string(form, "purchaseDate"),
                  due: string(form, "due"),
                },
              }
            : {}),
        });
      }}
    >
      <fieldset className={styles.fieldset}>
        <legend>Informações do veículo</legend>
        <div className={styles.fields}>
          <Field label="Marca" name="brand" value={v?.brand} />
          <Field label="Modelo" name="model" value={v?.model} />
          <Field label="Versão" name="version" value={v?.version} />
          <Field
            label="Ano / modelo"
            name="year"
            type="number"
            min={1900}
            max={new Date().getFullYear() + 2}
            value={v?.year || new Date().getFullYear()}
          />
          <Field
            label="Preço anunciado (R$)"
            name="price"
            type="number"
            min="0.01"
            max="1000000000"
            step="0.01"
            value={vehicle ? (Number(vehicle.price) / 100).toFixed(2) : ""}
          />
          <Field
            label="Quilometragem"
            name="km"
            type="number"
            min={0}
            max={9999999}
            value={v?.km ?? 0}
          />
          <label>
            Câmbio
            <AdminSelect
              name="transmission"
              defaultValue={v?.transmission || "Manual"}
            >
              <option>Manual</option>
              <option>Automático</option>
            </AdminSelect>
          </label>
          <label>
            Categoria
            <AdminSelect name="category" defaultValue={v?.category || "Hatch"}>
              {[
                "Hatch",
                "SUV",
                "Sedã",
                "Picape",
                "Perua",
                "Van",
                "Cupê",
                "Conversível",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </AdminSelect>
          </label>
          <Field label="Combustível" name="fuel" value={v?.fuel || "Flex"} />
          <Field label="Cor" name="color" value={v?.color} />
          <Field label="Potência" name="power" value={v?.power} />
          <Field
            label="Etiqueta do anúncio (opcional)"
            name="badge"
            value={v?.badge}
            required={false}
          />
        </div>
      </fieldset>
      <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
        <legend>Identificação interna · não aparece no anúncio</legend>
        <div className={styles.fields}>
          <Field
            label="Placa (opcional)"
            name="plate"
            value={vehicle?.internal.plate}
            required={false}
          />
          <Field
            label="Chassi (opcional)"
            name="vin"
            value={vehicle?.internal.vin}
            required={false}
          />
          <label className={styles.full}>
            Observações internas
            <textarea
              name="internalNote"
              maxLength={2000}
              defaultValue={vehicle?.internal.note}
            />
          </label>
        </div>
      </fieldset>
      <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
        <legend>Opcionais · um item por linha</legend>
        <div className={styles.fields}>
          {(["comfort", "safety", "technology"] as const).map((key, i) => (
            <label key={key}>
              {["Conforto", "Segurança", "Tecnologia"][i]}
              <textarea
                name={key}
                defaultValue={v?.features[key].join("\n")}
                maxLength={5000}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {!vehicle && (
        <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
          <legend>Aquisição e conta a pagar</legend>
          <p className={styles.notice}>
            O custo de aquisição gera uma conta a pagar. Registre os pagamentos
            no Financeiro. Veículo recebido em troca ou consignado exige um
            fluxo específico e não deve ser lançado como compra comum.
          </p>
          <div className={styles.fields}>
            <Field
              label="Custo de aquisição (R$)"
              name="cost"
              type="number"
              min="0.01"
              step="0.01"
            />
            <Field label="Fornecedor / vendedor" name="supplier" />
            <Field
              label="Data da compra"
              name="purchaseDate"
              type="date"
              value={today()}
              max={today()}
            />
            <Field
              label="Vencimento da compra"
              name="due"
              type="date"
              value={today()}
            />
          </div>
        </fieldset>
      )}
      <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
        <legend>Estoque e publicação</legend>
        <div className={styles.fields}>
          <label>
            Situação
            <AdminSelect
              name="status"
              defaultValue={vehicle?.status || "preparation"}
            >
              <option value="preparation">Em preparação</option>
              <option value="available">Disponível</option>
              <option value="reserved">Reservado</option>
            </AdminSelect>
          </label>
          {vehicle && (
            <label className={styles.check}>
              <input
                type="checkbox"
                name="published"
                defaultChecked={vehicle.published}
              />
              Publicar anúncio no site
            </label>
          )}
        </div>
        <p className={styles.help}>
          Somente veículos disponíveis, publicados e com foto aparecem no site.
          Cadastre primeiro e depois adicione as fotos.
        </p>
      </fieldset>
    </Form>
  );
}
export function OperationForm({
  kind,
  data,
  onSave,
  onClose,
}: {
  kind: Operation["kind"];
  data: AdminData;
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  const requestId = useRef(crypto.randomUUID());
  const isReturn = kind.endsWith("_return");
  const originals = data.operations.filter(
    (o) =>
      o.kind === (kind === "sale_return" ? "sale" : "purchase") &&
      !data.operations.some((r) => r.parent_id === o.id),
  );
  const [parts, setParts] = useState([{ amount: "", due: today() }]);
  const [parent, setParent] = useState("");
  const [customerId, setCustomerId] = useState("");
  const original = data.operations.find((o) => o.id === parent);
  const returnPaid = data.entries
    .filter((e) => e.operation_id === parent)
    .reduce((s, e) => s + Number(e.paid), 0);
  return (
    <Form
      onClose={onClose}
      onSave={async (form) => {
        await onSave({
          requestId: requestId.current,
          kind,
          parentId: parent || undefined,
          vehicleId: string(form, "vehicleId") || undefined,
          party:
            kind === "sale"
              ? data.customers.find((c) => c.id === customerId)?.name ||
                "Cliente"
              : string(form, "party"),
          customerId: kind === "sale" ? customerId : undefined,
          date: string(form, "date"),
          note: string(form, "note"),
          category: string(form, "category"),
          ...(!isReturn
            ? {
                amount: cents(string(form, "amount")),
                installments: parts.map((p) => ({
                  amount: cents(p.amount),
                  due: p.due,
                })),
              }
            : {}),
        });
      }}
    >
      <div className={styles.fields}>
        {isReturn ? (
          <label className={styles.full}>
            Operação original
            <AdminSelect
              aria-label="Operação original"
              value={parent}
              onChange={(e) => setParent(e.target.value)}
              required
            >
              <option value="">Selecione</option>
              {originals.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.party} · {money(o.amount)} · {o.date}
                </option>
              ))}
            </AdminSelect>
          </label>
        ) : (
          <label className={styles.full}>
            Veículo{" "}
            {kind === "expense"
              ? "(opcional — deixe em branco para despesa da empresa)"
              : ""}
            <AdminSelect name="vehicleId" required={kind === "sale"}>
              <option value="">
                {kind === "expense"
                  ? "Despesa operacional da empresa"
                  : "Selecione"}
              </option>
              {data.vehicles
                .filter((v) =>
                  kind === "sale"
                    ? ["available", "reserved"].includes(v.status)
                    : v.status !== "returned",
                )
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.data.brand} {v.data.model} {v.data.year} ·{" "}
                    {v.id.slice(0, 8)}
                  </option>
                ))}
            </AdminSelect>
          </label>
        )}
        {kind === "sale" ? (
          <label>
            Cliente cadastrado
            <AdminSelect
              aria-label="Cliente cadastrado"
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">Selecione o cliente</option>
              {data.customers
                .filter((c) => !c.archived)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.phone}
                  </option>
                ))}
            </AdminSelect>
            <small>Cadastre primeiro na seção Clientes.</small>
          </label>
        ) : (
          <Field
            label={
              isReturn ? "Cliente / fornecedor" : "Beneficiário / fornecedor"
            }
            name="party"
            key={parent}
            value={original?.party}
          />
        )}
        <Field
          label="Data da operação"
          name="date"
          type="date"
          max={today()}
          value={today()}
        />
        {!isReturn && (
          <Field
            label="Valor total (R$)"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
          />
        )}
        {kind === "expense" && <Field label="Categoria" name="category" />}
        <label className={styles.full}>
          {isReturn
            ? "Motivo da devolução integral"
            : "Descrição / condições da operação"}
          <textarea name="note" required minLength={3} maxLength={2000} />
        </label>
      </div>
      {isReturn ? (
        <p className={styles.notice} style={{ marginTop: 20 }}>
          {original
            ? `Devolução integral de ${money(original.amount)}. As parcelas pendentes serão canceladas. Será criada uma conta de restituição de ${money(returnPaid)}, correspondente aos pagamentos registrados. O veículo ficará ${kind === "sale_return" ? "em preparação, sem publicação" : "devolvido ao fornecedor"}.`
            : "Selecione a operação para conferir os valores. Devoluções parciais não estão disponíveis neste fluxo."}
        </p>
      ) : (
        <fieldset className={styles.fieldset} style={{ marginTop: 24 }}>
          <legend>Parcelas {kind === "sale" ? "a receber" : "a pagar"}</legend>
          <p className={styles.help} style={{ marginBottom: 12 }}>
            A soma das parcelas deve corresponder ao total. O pagamento será
            registrado separadamente no Financeiro.
          </p>
          {parts.map((p, i) => (
            <div key={i} className={styles.installment}>
              <label>
                Valor (R$)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={p.amount}
                  onChange={(e) =>
                    setParts(
                      parts.map((x, j) =>
                        i === j ? { ...x, amount: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Vencimento
                <input
                  type="date"
                  required
                  value={p.due}
                  onChange={(e) =>
                    setParts(
                      parts.map((x, j) =>
                        i === j ? { ...x, due: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className={styles.smallButton}
                disabled={parts.length === 1}
                aria-label={`Remover parcela ${i + 1}`}
                onClick={() => setParts(parts.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            className={styles.secondary}
            type="button"
            disabled={parts.length >= 120}
            onClick={() => setParts([...parts, { amount: "", due: today() }])}
          >
            <Plus size={16} />
            Adicionar parcela
          </button>
        </fieldset>
      )}
    </Form>
  );
}
export function PaymentForm({
  entry,
  operation,
  onSave,
  onClose,
}: {
  entry: Entry;
  operation: Operation;
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  const requestId = useRef(crypto.randomUUID());
  return (
    <Form
      onClose={onClose}
      onSave={async (form) => {
        await onSave({
          requestId: requestId.current,
          entryId: entry.id,
          amount: cents(string(form, "amount")),
          date: string(form, "date"),
          method: string(form, "method"),
          note: string(form, "note"),
        });
      }}
    >
      <p className={styles.notice}>
        Registro manual: confira o pagamento antes de confirmar. Esta ação não
        movimenta dinheiro. Saldo pendente:{" "}
        {money(Number(entry.amount) - Number(entry.paid))}.
      </p>
      <div className={styles.fields}>
        <Field
          label="Valor pago / recebido (R$)"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          max={(Number(entry.amount) - Number(entry.paid)) / 100}
          value={((Number(entry.amount) - Number(entry.paid)) / 100).toFixed(2)}
        />
        <Field
          label="Data do pagamento"
          name="date"
          type="date"
          value={today()}
          min={operation.date}
          max={today()}
        />
        <label>
          Forma de pagamento
          <AdminSelect name="method">
            {[
              "Pix",
              "Dinheiro",
              "Transferência",
              "Cartão",
              "Boleto",
              "Outro",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </AdminSelect>
        </label>
        <label>
          Referência / observação
          <textarea name="note" maxLength={1000} />
        </label>
      </div>
    </Form>
  );
}
export function Photos({
  vehicle,
  onChange,
  onClose,
}: {
  vehicle: AdminVehicle;
  onChange: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function request(url: string, options: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, options);
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Não foi possível salvar.");
      await onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na operação.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.form}>
      <p className={styles.notice}>
        Use JPG, PNG ou WebP de até 3 MB. Recomendado: 1920 × 1440. As fotos
        serão otimizadas e a capa aparece no anúncio.
      </p>
      <label>
        Adicionar foto
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy || vehicle.photos.length >= 20}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (!file) return;
            const form = new FormData();
            form.set("vehicleId", vehicle.id);
            form.set("photo", file);
            void request("/api/admin/photos", { method: "POST", body: form });
            e.currentTarget.value = "";
          }}
        />
      </label>
      <p className={styles.help}>
        {vehicle.photos.length} de 20 fotos {busy ? "· Processando…" : ""}
      </p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.photos}>
        {vehicle.photos.map((photo, i) => (
          <div className={styles.photo} key={photo.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${photo.id}`}
              alt={`Foto ${i + 1} do veículo`}
            />
            <div>
              <button
                disabled={busy || i === 0}
                onClick={() =>
                  request("/api/admin/photos", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      vehicleId: vehicle.id,
                      photoId: photo.id,
                      action: "cover",
                    }),
                  })
                }
              >
                {i === 0 ? "Capa" : "Usar como capa"}
              </button>
              <button
                disabled={busy}
                onClick={() =>
                  request("/api/admin/photos", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      vehicleId: vehicle.id,
                      photoId: photo.id,
                      action: "delete",
                    }),
                  })
                }
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.formFoot}>
        <button
          type="button"
          className={styles.primary}
          onClick={onClose}
          disabled={busy}
        >
          Concluir
        </button>
      </div>
    </div>
  );
}
export function VoidPaymentForm({
  onSave,
  onClose,
}: {
  onSave: (body: unknown) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <Form
      onClose={onClose}
      onSave={async (form) => onSave({ reason: string(form, "reason") })}
    >
      <p className={styles.notice}>
        Use somente para corrigir um lançamento digitado incorretamente. O
        registro será preservado como anulado e o saldo da conta será
        recalculado. Isso não devolve dinheiro nem substitui uma devolução
        comercial.
      </p>
      <label>
        Motivo da correção
        <textarea name="reason" required minLength={5} maxLength={1000} />
      </label>
    </Form>
  );
}

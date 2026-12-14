import { z } from "zod";
export const statuses = {
  preparation: "Em preparação",
  available: "Disponível",
  reserved: "Reservado",
  sold: "Vendido",
  returned: "Devolvido ao fornecedor",
};
export const kinds = {
  purchase: "Compra",
  sale: "Venda",
  expense: "Despesa",
  sale_return: "Devolução de venda",
  purchase_return: "Devolução de compra",
};
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export const money = (cents: number | string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(cents) / 100,
  );
export function cents(input: string) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input))
    throw new Error("Informe um valor positivo com até duas casas decimais.");
  const [whole, fraction = ""] = input.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result) || result <= 0 || result > 100000000000)
    throw new Error("Valor fora do limite permitido.");
  return result;
}
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(`${v}T12:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Data inválida");
const amount = z.number().int().positive().max(100000000000);
const text = z.string().trim().min(1).max(160);
export const vehicleSchema = z.object({
  requestId: z.uuid(),
  id: z.uuid().optional(),
  revision: z.number().int().positive().optional(),
  internal: z
    .object({
      plate: z
        .string()
        .trim()
        .toUpperCase()
        .regex(
          /^(?:[A-Z]{3}[0-9][A-Z0-9][0-9]{2})?$/,
          "Placa inválida. Use somente letras e números.",
        ),
      vin: z.string().trim().toUpperCase().max(25),
      note: z.string().trim().max(2000),
    })
    .default({ plate: "", vin: "", note: "" }),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140),
  brand: text,
  model: text,
  version: text,
  year: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear() + 2),
  price: amount,
  km: z.number().int().min(0).max(9999999),
  transmission: z.enum(["Manual", "Automático"]),
  fuel: text,
  color: text,
  power: text,
  category: z.enum([
    "Hatch",
    "SUV",
    "Sedã",
    "Picape",
    "Perua",
    "Van",
    "Cupê",
    "Conversível",
  ]),
  badge: z.string().trim().max(40).default(""),
  features: z.object({
    comfort: z.array(text).max(40),
    safety: z.array(text).max(40),
    technology: z.array(text).max(40),
  }),
  status: z.enum(["preparation", "available", "reserved"]),
  published: z.boolean(),
  purchase: z.object({ amount, party: text, date, due: date }).optional(),
});
export const operationSchema = z.object({
  requestId: z.uuid(),
  kind: z.enum(["sale", "expense", "sale_return", "purchase_return"]),
  vehicleId: z.uuid().optional(),
  parentId: z.uuid().optional(),
  customerId:z.uuid().optional(),
  amount: amount.optional(),
  party: text,
  category: z.string().trim().max(100).default(""),
  date: date.refine(
    (v) => v <= today(),
    "A operação não pode ter data futura.",
  ),
  note: z.string().trim().min(3).max(2000),
  installments: z
    .array(z.object({ amount, due: date }))
    .min(1)
    .max(120)
    .optional(),
});
export const paymentSchema = z.object({
  requestId: z.uuid(),
  entryId: z.uuid(),
  amount,
  date: date.refine(
    (v) => v <= today(),
    "O pagamento não pode ter data futura.",
  ),
  method: z.enum([
    "Pix",
    "Dinheiro",
    "Transferência",
    "Cartão",
    "Boleto",
    "Outro",
  ]),
  note: z.string().trim().max(1000).default(""),
});
export type VehicleInput = z.infer<typeof vehicleSchema>;
export type OperationInput = z.infer<typeof operationSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;

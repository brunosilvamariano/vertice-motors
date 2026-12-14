import { z } from "zod";
export function normalizeDocument(value: string) {
  return value.toUpperCase().replace(/[.\/\-\s]/g, "");
}
export function validDocument(value: string, type: "individual" | "company") {
  const doc = normalizeDocument(value);
  if (!doc) return true;
  if (type === "individual") {
    if (!/^\d{11}$/.test(doc) || /^(\d)\1+$/.test(doc)) return false;
    for (let n = 9; n <= 10; n++) {
      const sum = Array.from(doc.slice(0, n)).reduce(
        (s, x, i) => s + Number(x) * (n + 1 - i),
        0,
      );
      const d = (sum * 10) % 11;
      if (Number(doc[n]) !== (d === 10 ? 0 : d)) return false;
    }
    return true;
  }
  if (!/^[A-Z0-9]{12}\d{2}$/.test(doc) || /^(\d)\1+$/.test(doc)) return false;
  for (let n = 12; n <= 13; n++) {
    const weights =
      n === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = Array.from(doc.slice(0, n)).reduce(
      (s, x, i) => s + (x.charCodeAt(0) - 48) * weights[i],
      0,
    );
    const rest = sum % 11;
    if (Number(doc[n]) !== (rest < 2 ? 0 : 11 - rest)) return false;
  }
  return true;
}
const optional = z.string().trim().max(160).default("");
export const customerSchema = z
  .object({
    id: z.uuid().optional(),
    requestId: z.uuid(),
    revision: z.number().int().positive().optional(),
    name: z.string().trim().min(3).max(160),
    personType: z.enum(["individual", "company"]),
    document: z
      .string()
      .trim()
      .max(24)
      .transform(normalizeDocument)
      .default(""),
    phone: z
      .string()
      .transform((v) => v.replace(/\D/g, ""))
      .refine(
        (v) => /^\d{10,11}$/.test(v),
        "Informe DDD e telefone com 10 ou 11 dígitos.",
      ),
    email: z
      .union([z.literal(""), z.email()])
      .transform((v) => v.toLowerCase())
      .default(""),
    address: z.object({
      postalCode: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .refine((v) => v === "" || /^\d{8}$/.test(v), "CEP inválido.")
        .default(""),
      street: optional,
      number: z.string().trim().max(30).default(""),
      complement: optional,
      neighborhood: optional,
      city: optional,
      state: z
        .string()
        .regex(
          /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)?$/,
        )
        .default(""),
    }),
    note: z.string().trim().max(2000).default(""),
    archived: z.boolean().default(false),
  })
  .refine((v) => validDocument(v.document, v.personType), {
    path: ["document"],
    message: "CPF/CNPJ com formato ou dígitos verificadores inválidos.",
  });
export type CustomerInput = z.infer<typeof customerSchema>;
export type Customer = {
  id: string;
  name: string;
  person_type: "individual" | "company";
  document: string | null;
  phone: string;
  email: string;
  address: CustomerInput["address"];
  note: string;
  created_by: string;
  revision: number;
  archived: boolean;
  created_at: string;
};

import { z } from "zod";
const link = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (value) => !value || /^https:\/\//i.test(value),
    "Use um endereço HTTPS.",
  )
  .default("");
export const publicCompanySchema = z.object({
  accentLight: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#a34c29"),
  accentDark: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#e8b782"),
  whatsapp: z
    .string()
    .regex(/^55\d{10,11}$/, "Informe WhatsApp com 55, DDD e número."),
  logoUrl: z
    .string()
    .trim()
    .max(1000)
    .refine(
      (value) =>
        !value ||
        (value.startsWith("/") && !value.startsWith("//")) ||
        /^https:\/\//i.test(value),
      "Use uma logo local ou HTTPS.",
    )
    .default(""),
  facebook: link,
  instagram: link,
  address: z.string().trim().max(350).default(""),
  locationName: z.string().trim().max(160).default(""),
  mapsUrl: link,
  siteUrl: link,
});
export const companySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(3).max(100),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(3)
    .max(70),
  domains: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/)
        .max(253),
    )
    .max(10)
    .default([]),
  publicData: publicCompanySchema,
});
export type CompanyInput = z.infer<typeof companySchema>;
export type PublicCompany = z.infer<typeof publicCompanySchema> & {
  id: string;
  name: string;
  slug: string;
};

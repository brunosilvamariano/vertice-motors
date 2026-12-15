import { z } from "zod";
import { publicCompanySchema } from "@clarideias/compartilhado/company";
export { publicCompanySchema } from "@clarideias/compartilhado/company";
export type { PublicCompany } from "@clarideias/compartilhado/company";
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

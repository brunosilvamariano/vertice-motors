import { z } from "zod";
import { publicCompanySchema } from "./company";
export const publicSiteSchema = z.object({
  company: publicCompanySchema.extend({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
  }),
  vehicles: z.array(
    z.object({
      slug: z.string(),
      brand: z.string(),
      brandId: z.string(),
      model: z.string(),
      version: z.string(),
      year: z.number(),
      price: z.number(),
      km: z.number(),
      transmission: z.enum(["Manual", "Automático"]),
      fuel: z.string(),
      color: z.string(),
      image: z.string(),
      photos: z.array(z.string()).optional(),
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
      badge: z.string().optional(),
      power: z.string(),
      whatsapp: z.string().optional(),
      features: z.object({
        comfort: z.array(z.string()),
        safety: z.array(z.string()),
        technology: z.array(z.string()),
      }),
    }),
  ),
});
export type PublicSite = z.infer<typeof publicSiteSchema>;

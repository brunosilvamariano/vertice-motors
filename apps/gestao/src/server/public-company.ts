import "server-only";
import { headers } from "next/headers";
import { getPrisma } from "./prisma";
import type { PublicCompany } from "@/features/companies/validation";
export function asPublicCompany(company: {
  id: string;
  name: string;
  slug: string;
  public_data: unknown;
}): PublicCompany {
  const data = company.public_data as Partial<PublicCompany>;
  return {
    accentLight: /^#[0-9a-f]{6}$/i.test(data.accentLight || "")
      ? data.accentLight!
      : "#a34c29",
    accentDark: /^#[0-9a-f]{6}$/i.test(data.accentDark || "")
      ? data.accentDark!
      : "#e8b782",
    id: company.id,
    name: company.name,
    slug: company.slug,
    whatsapp: data.whatsapp || "",
    logoUrl: data.logoUrl || "",
    facebook: data.facebook || "",
    instagram: data.instagram || "",
    address: data.address || "",
    locationName: data.locationName || company.name,
    mapsUrl: data.mapsUrl || "",
    siteUrl: data.siteUrl || "",
  };
}
export async function publicCompanyBySlug(slug: string) {
  return getPrisma().erp_companies.findFirst({ where: { slug, active: true } });
}
export async function publicCompanyByHostname(hostname: string) {
  const domain = await getPrisma().erp_company_domains.findUnique({
    where: { hostname },
    include: { company: true },
  });
  return domain?.company.active ? domain.company : null;
}
export async function getPublicCompany(): Promise<PublicCompany> {
  const raw = (await headers()).get("host") || "";
  const hostname = new URL("http://" + raw).hostname.toLowerCase();
  const company = await publicCompanyByHostname(hostname);
  if (!company) throw new Error("Revenda indisponível.");
  return asPublicCompany(company);
}

import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getPrisma } from "./prisma";
import { databaseConfigured } from "./db";
import type { PublicCompany } from "@/features/companies/validation";
import { site } from "@/data/site";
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
export const getPublicCompany = cache(async (): Promise<PublicCompany> => {
  if (!databaseConfigured())
    return {
      id: "demo",
      slug: "vertice-motors",
      ...site,
      logoUrl: "/logo.svg",
      address: "Rua Visconde de Taunay, 235 — Centro, Joinville/SC",
      locationName: "Shopping Mueller · Joinville",
      siteUrl: "",
      accentLight: "#a34c29",
      accentDark: "#e8b782",
    };
  const raw = (await headers()).get("host") || "";
  let hostname = "";
  try {
    hostname = new URL(`http://${raw}`).hostname.toLowerCase();
  } catch {
    notFound();
  }
  const domain = await getPrisma().erp_company_domains.findUnique({
    where: { hostname },
    include: { company: true },
  });
  if (!domain?.company.active) {
    if (
      process.env.BETTER_AUTH_URL &&
      hostname === new URL(process.env.BETTER_AUTH_URL).hostname
    )
      redirect("/admin");
    notFound();
  }
  return asPublicCompany(domain.company);
});

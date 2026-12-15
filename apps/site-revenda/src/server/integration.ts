import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  publicSiteSchema,
  type PublicSite,
} from "@clarideias/compartilhado/public-site";
import { vehicles } from "@/data/vehicles";
import { site } from "@/data/site";
export function managementOrigin() {
  const value = process.env.GESTAO_API_URL;
  if (!value) throw new Error("Configure GESTAO_API_URL no servidor do site.");
  const url = new URL(value);
  const local =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error("GESTAO_API_URL deve ser uma origem HTTPS válida.");
  return url.origin;
}
export const getPublicSite = cache(async (): Promise<PublicSite> => {
  if (process.env.CATALOG_MODE === "demo")
    return {
      company: {
        id: "demo",
        slug: "vertice-motors",
        ...site,
        logoUrl: "/logo.svg",
        address: "Rua Visconde de Taunay, 235 — Centro, Joinville/SC",
        locationName: "Shopping Mueller · Joinville",
        siteUrl: "",
        accentLight: "#a34c29",
        accentDark: "#e8b782",
      },
      vehicles,
    };
  const endpoint = new URL("/api/public/site", managementOrigin());
  if (process.env.SITE_COMPANY_SLUG)
    endpoint.searchParams.set("slug", process.env.SITE_COMPANY_SLUG);
  else {
    let hostname: string;
    try {
      hostname = new URL(
        "http://" + ((await headers()).get("host") || ""),
      ).hostname.toLowerCase();
    } catch {
      notFound();
    }
    endpoint.searchParams.set("hostname", hostname);
  }
  // Server-to-server only: never forward visitor cookies or credentials to the public catalog.
  const response = await fetch(endpoint, {
    cache: "no-store",
    redirect: "error",
    credentials: "omit",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Catálogo temporariamente indisponível.");
  return publicSiteSchema.parse(await response.json());
});

import {
  publicCompanyByHostname,
  publicCompanyBySlug,
  asPublicCompany,
} from "@/server/public-company";
import { catalogForCompany } from "@/server/catalog";
import { publicSiteSchema } from "@clarideias/compartilhado/public-site";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const hostname = search.get("hostname"),
    slug = search.get("slug");
  if (
    !hostname === !slug ||
    (hostname && !/^(?:[a-z0-9-]+\.)*[a-z0-9-]+$/.test(hostname)) ||
    (hostname && hostname.length > 253) ||
    (slug && !/^[a-z0-9-]{3,70}$/.test(slug))
  )
    return new Response(null, { status: 400 });
  try {
    const company = slug
      ? await publicCompanyBySlug(slug)
      : await publicCompanyByHostname(hostname!);
    if (!company) return new Response(null, { status: 404 });
    // The allowlist strips database/internal fields before they leave the management app.
    const result = publicSiteSchema.parse({
      company: asPublicCompany(company),
      vehicles: await catalogForCompany(
        company.id,
        new URL(
          `/api/public/dealerships/${company.slug}/media/`,
          process.env.BETTER_AUTH_URL || request.url,
        ).href,
      ),
    });
    return Response.json(result, {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json(
      { error: "Catálogo temporariamente indisponível." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

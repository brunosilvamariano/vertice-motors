import { publicCompanyBySlug, asPublicCompany } from "@/server/public-company";
import { catalogForCompany } from "@/server/catalog";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{3,70}$/.test(slug))
    return new Response(null, { status: 404 });
  const company = await publicCompanyBySlug(slug);
  if (!company) return new Response(null, { status: 404 });
  return Response.json(
    {
      company: asPublicCompany(company),
      vehicles: await catalogForCompany(
        company.id,
      new URL(`/api/public/dealerships/${slug}/media/`,process.env.BETTER_AUTH_URL||request.url).href,
      ),
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

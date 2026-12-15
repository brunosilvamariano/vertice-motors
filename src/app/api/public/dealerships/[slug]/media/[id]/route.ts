import { z } from "zod";
import { publicCompanyBySlug } from "@/server/public-company";
import { companyRead } from "@/features/companies/scope";
import { getPool } from "@/server/db";
import { photoResponse } from "@/server/public-media";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const company = await publicCompanyBySlug(slug);
  if (!company) return new Response(null, { status: 404 });
  return companyRead(getPool(), company.id, async (db) =>
    photoResponse(
      (await db.query("SELECT * FROM erp_photos WHERE id=$1", [id])).rows[0],
    ),
  );
}

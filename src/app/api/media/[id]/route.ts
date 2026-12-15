import { z } from "zod";
import { getPool } from "@/server/db";
import { getMember } from "@/server/auth";
import { readPhoto } from "@/server/photo-storage";
import { getPublicCompany } from "@/server/public-company";
import { actorTransaction, companyRead } from "@/features/companies/scope";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const input = z.uuid().safeParse((await params).id);
    if (!input.success) return new Response(null, { status: 404 });
    const member = await getMember();
    const query = async (db: import("pg").PoolClient) =>
      (await db.query("SELECT * FROM erp_photos WHERE id=$1", [input.data]))
        .rows[0];
    const photo =
      member && member.role !== "support"
        ? await actorTransaction(getPool(), member.id, query)
        : await companyRead(getPool(), (await getPublicCompany()).id, query);
    if (!photo) return new Response(null, { status: 404 });
    const bytes = await readPhoto(photo.storage_key, photo.storage_url);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

import { z } from "zod";
import { getPool } from "@/server/db";
import { getMember } from "@/server/auth";
import { readPhoto } from "@/server/photo-storage";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const input = z.uuid().safeParse((await params).id);
    if (!input.success) return new Response(null, { status: 404 });
    const photo = (
      await getPool().query(
        "SELECT p.*,v.published,v.status FROM erp_photos p JOIN erp_vehicles v ON v.id=p.vehicle_id WHERE p.id=$1",
        [input.data],
      )
    ).rows[0];
    if (!photo) return new Response(null, { status: 404 });
    const isPublic = photo.published && photo.status === "available";
    if (!isPublic) {const member=await getMember();if(!member||member.role==='support')return new Response(null,{status:404});}
    const bytes = await readPhoto(photo.storage_key, photo.storage_url);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}

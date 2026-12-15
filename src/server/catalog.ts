import "server-only";
import { cache } from "react";
import { vehicles as demo, type Vehicle } from "@/data/vehicles";
import { databaseConfigured, getPool } from "./db";
import { getPublicCompany } from "./public-company";
import { companyRead } from "@/features/companies/scope";
export async function catalogForCompany(
  companyId: string,
  mediaBase = "/api/media/",
): Promise<Vehicle[]> {
  const rows = await companyRead(
    getPool(),
    companyId,
    async (db) =>
      (
        await db.query(`SELECT v.slug,v.price,v.data,
 (SELECT jsonb_agg(p.id ORDER BY p.position,p.created_at) FROM erp_photos p WHERE p.vehicle_id=v.id) photos
 FROM erp_vehicles v WHERE v.published=true AND v.status='available' AND EXISTS(SELECT 1 FROM erp_photos p WHERE p.vehicle_id=v.id) ORDER BY v.created_at DESC`)
      ).rows,
  );
  return rows.map((row) => ({
    ...row.data,
    slug: row.slug,
    brandId: row.data.brand
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ""),
    price: Number(row.price) / 100,
    image: mediaBase + row.photos[0],
    photos: row.photos.map((id: string) => mediaBase + id),
  }));
}
export const getCatalog = cache(async (): Promise<Vehicle[]> => {
  if (!databaseConfigured()) {
    if (process.env.CATALOG_MODE === "database")
      throw new Error("Configure o banco do catálogo operacional.");
    return demo;
  }
  return catalogForCompany((await getPublicCompany()).id);
});

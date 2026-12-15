import { beginActor } from "@/features/companies/scope";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { checkOrigin, requireMember } from "@/server/auth";
import { getPool } from "@/server/db";
import { failure, json } from "@/server/http";
import { audit, BusinessError } from "@/features/admin/service";
import { removeStoredPhoto, storePhoto } from "@/server/photo-storage";
export const runtime = "nodejs";
export async function POST(request: Request) {
  let stored: Awaited<ReturnType<typeof storePhoto>> | undefined;
  try {
    checkOrigin(request);
    const member = await requireMember(["owner", "sales"]);
    if (Number(request.headers.get("content-length") || 0) > 3500000)
      return json({ error: "Use uma foto de até 3 MB." }, 413);
    const form = await request.formData();
    const vehicleId = z.uuid().parse(form.get("vehicleId"));
    const photo = form.get("photo");
    if (!(photo instanceof File) || photo.size > 3000000 || photo.size === 0)
      return json({ error: "Selecione uma foto de até 3 MB." }, 400);
    const image = sharp(Buffer.from(await photo.arrayBuffer()), {
      limitInputPixels: 24000000,
    });
    let bytes: Buffer;
    try {
      const meta = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format || ""))
        return json({ error: "Use uma foto JPG, PNG ou WebP." }, 400);
      bytes = await image
        .rotate()
        .resize({
          width: 1920,
          height: 1440,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      return json(
        {
          error:
            "O arquivo não é uma imagem válida ou excede a resolução permitida.",
        },
        400,
      );
    }
    const id = randomUUID(),
      db = await getPool().connect();
    try {
      await db.query("BEGIN");
      const companyId = await beginActor(db, member.id);
      const vehicle = (
        await db.query(
          "SELECT status FROM erp_vehicles WHERE id=$1 FOR UPDATE",
          [vehicleId],
        )
      ).rows[0];
      if (!vehicle || ["sold", "returned"].includes(vehicle.status))
        throw new BusinessError("Veículo indisponível para alteração.");
      const count = Number(
        (
          await db.query(
            "SELECT count(*)::int total FROM erp_photos WHERE vehicle_id=$1",
            [vehicleId],
          )
        ).rows[0].total,
      );
      if (count >= 20)
        throw new BusinessError("Limite de 20 fotos por veículo.");
      stored = await storePhoto(id, bytes, companyId);
      await db.query(
        "INSERT INTO erp_photos(id,vehicle_id,storage_key,storage_url,position) VALUES($1,$2,$3,$4,$5)",
        [id, vehicleId, stored.key, stored.url, count],
      );
      await db.query(
        "UPDATE erp_vehicles SET revision=revision+1 WHERE id=$1",
        [vehicleId],
      );
      await audit(db, member.id, "photo.created", id, { vehicleId });
      await db.query("COMMIT");
    } catch (error) {
      await db.query("ROLLBACK");
      if (stored)
        await removeStoredPhoto(stored.key, stored.url).catch(() =>
          console.error("ERP orphan photo cleanup required"),
        );
      throw error;
    } finally {
      db.release();
    }
    return json({ id });
  } catch (error) {
    return failure(error);
  }
}
export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const member = await requireMember(["owner", "sales"]);
    const input = z
      .object({
        vehicleId: z.uuid(),
        photoId: z.uuid(),
        action: z.enum(["cover", "delete"]),
      })
      .parse(await request.json());
    const db = await getPool().connect();
    let photo: { storage_key: string; storage_url: string } | undefined;
    try {
      await db.query("BEGIN");
      const companyId = await beginActor(db, member.id);
      const vehicle = (
        await db.query(
          "SELECT status,published FROM erp_vehicles WHERE id=$1 FOR UPDATE",
          [input.vehicleId],
        )
      ).rows[0];
      if (!vehicle || ["sold", "returned"].includes(vehicle.status))
        throw new BusinessError("Veículo indisponível para alteração.");
      photo = (
        await db.query(
          "SELECT * FROM erp_photos WHERE id=$1 AND vehicle_id=$2",
          [input.photoId, input.vehicleId],
        )
      ).rows[0];
      if (!photo) throw new BusinessError("Foto não encontrada.");
      if (input.action === "cover") {
        await db.query(
          "UPDATE erp_photos SET position=position+1 WHERE vehicle_id=$1",
          [input.vehicleId],
        );
        await db.query("UPDATE erp_photos SET position=0 WHERE id=$1", [
          input.photoId,
        ]);
      } else {
        const count = (
          await db.query(
            "SELECT count(*)::int n FROM erp_photos WHERE vehicle_id=$1",
            [input.vehicleId],
          )
        ).rows[0].n;
        if (vehicle.published && count <= 1)
          throw new BusinessError(
            "Despublique antes de excluir a última foto.",
          );
        await db.query("DELETE FROM erp_photos WHERE id=$1", [input.photoId]);
      }
      await db.query(
        "UPDATE erp_vehicles SET revision=revision+1 WHERE id=$1",
        [input.vehicleId],
      );
      await audit(db, member.id, `photo.${input.action}`, input.photoId, {
        vehicleId: input.vehicleId,
      });
      await db.query("COMMIT");
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
    if (input.action === "delete" && photo)
      await removeStoredPhoto(photo.storage_key, photo.storage_url).catch(() =>
        console.error("ERP orphan photo cleanup required"),
      );
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}

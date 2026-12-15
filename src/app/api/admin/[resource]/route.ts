import { beginActor } from "@/features/companies/scope";
import { AccessError, checkOrigin, requireMember } from "@/server/auth";
import { getPool } from "@/server/db";
import { adminData } from "@/server/admin-data";
import { failure, json } from "@/server/http";
import {
  audit,
  recordOperation,
  recordPayment,
  saveVehicle,
  voidPayment,
} from "@/features/admin/service";
import { z } from "zod";
import { saveCustomer } from "@/server/customers";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ resource: string }> },
) {
  try {
    const member = await requireMember();
    if ((await params).resource !== "data")
      return json({ error: "Não encontrado." }, 404);
    return json(await adminData(member));
  } catch (error) {
    return failure(error);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ resource: string }> },
) {
  try {
    checkOrigin(request);
    const resource = (await params).resource;
    const member = await requireMember(
      resource === "vehicles"
        ? ["owner", "sales"]
        : resource === "customers"
          ? ["owner", "sales", "finance"]
          : resource === "operations"
            ? ["owner", "sales", "finance"]
            : resource === "settings"
              ? ["owner"]
              : ["owner", "finance"],
    );
    if (Number(request.headers.get("content-length") || 0) > 100000)
      return json({ error: "Solicitação muito grande." }, 413);
    const text = await request.text();
    if (text.length > 100000)
      return json({ error: "Solicitação muito grande." }, 413);
    const body = JSON.parse(text);
    const pool = getPool();
    if (resource === "customers")
      return json({ id: await saveCustomer(member, body) });
    if (
      resource === "operations" &&
      member.role === "sales" &&
      body.kind !== "sale"
    )
      throw new AccessError(
        403,
        "O vendedor pode registrar vendas. Outras movimentações exigem acesso financeiro.",
      );
    if (resource === "vehicles")
      return json({ id: await saveVehicle(pool, member.id, body) });
    if (resource === "operations")
      return json({ id: await recordOperation(pool, member.id, body) });
    if (resource === "payments")
      return json({ id: await recordPayment(pool, member.id, body) });
    if (resource === "void-payment") {
      const input = z
        .object({ id: z.uuid(), reason: z.string().trim().min(5).max(1000) })
        .parse(body);
      await voidPayment(pool, member.id, input.id, input.reason);
      return json({ ok: true });
    }
    if (resource === "settings") {
      const { stockMin } = z
        .object({ stockMin: z.number().int().min(0).max(10000) })
        .parse(body);
      const db = await pool.connect();
      try {
        await db.query("BEGIN");
        await beginActor(db, member.id);
        await db.query("UPDATE erp_settings SET stock_min=$1 WHERE id=1", [
          stockMin,
        ]);
        await audit(db, member.id, "settings.updated", "1", { stockMin });
        await db.query("COMMIT");
      } catch (e) {
        await db.query("ROLLBACK");
        throw e;
      } finally {
        db.release();
      }
      return json({ ok: true });
    }
    return json({ error: "Não encontrado." }, 404);
  } catch (error) {
    return failure(error);
  }
}

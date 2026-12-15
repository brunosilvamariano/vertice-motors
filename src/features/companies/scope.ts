import type { Pool, PoolClient } from "pg";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
export class CompanyAccessError extends Error {}
export async function beginCompany(
  db: PoolClient,
  companyId: string,
  mode: "private" | "catalog" = "private",
) {
  await db.query("SELECT set_config('clarideias.company_id',$1,true)", [
    companyId,
  ]);
  await db.query(
    mode === "catalog"
      ? "SET LOCAL ROLE clarideias_catalog"
      : "SET LOCAL ROLE clarideias_tenant",
  );
}
export async function beginActor(db: PoolClient, actor: string) {
  const row = (
    await db.query(
      "SELECT m.company_id FROM erp_members m JOIN erp_companies c ON c.id=m.company_id WHERE m.user_id=$1 AND m.active AND c.active AND m.role<>'support'",
      [actor],
    )
  ).rows[0];
  if (!row)
    throw new CompanyAccessError(
      "Seu acesso não está vinculado a uma revenda ativa.",
    );
  await beginCompany(db, row.company_id);
  return row.company_id as string;
}
export async function actorTransaction<T>(
  pool: Pool,
  actor: string,
  fn: (db: PoolClient) => Promise<T>,
) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await beginActor(db, actor);
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
export async function companyRead<T>(
  pool: Pool,
  companyId: string,
  fn: (db: PoolClient) => Promise<T>,
) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN READ ONLY");
    await beginCompany(db, companyId, "catalog");
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
export async function actorPrisma<T>(
  prisma: PrismaClient,
  actor: string,
  fn: (db: Prisma.TransactionClient) => Promise<T>,
) {
  return prisma.$transaction(async (db) => {
    const member = await db.erp_members.findUnique({
      where: { user_id: actor },
      include: { company: true },
    });
    if (!member?.active || !member.company?.active || member.role === "support")
      throw new CompanyAccessError("Revenda indisponível para este acesso.");
    await db.$executeRaw`SELECT set_config('clarideias.company_id',${member.company_id},true)`;
    await db.$executeRawUnsafe("SET LOCAL ROLE clarideias_tenant");
    return fn(db);
  });
}

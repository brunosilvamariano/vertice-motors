import { beginActor, actorPrisma } from "@/features/companies/scope";
import "server-only";
import { getPool } from "./db";
import type { Member } from "./auth";
import { getPrisma } from "./prisma";
import { canReadFinance } from "@/features/admin/roles";
import { securityActions, securityHistory } from "@/features/security/audit";
export async function adminData(member: Member) {
  if (member.role === "support")
    return {
      member,
      vehicles: [],
      operations: [],
      entries: [],
      payments: [],
      audits: await securityHistory(getPrisma()),
      customers: [],
      settings: { stock_min: 0 },
    };
  const db = await getPool().connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await beginActor(db, member.id);
    const vehicles = (
      await db.query(
        `SELECT v.*, COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'position',p.position) ORDER BY p.position,p.created_at) FROM erp_photos p WHERE p.vehicle_id=v.id),'[]') photos FROM erp_vehicles v ORDER BY v.created_at DESC`,
      )
    ).rows;
    const settings = (
      await db.query("SELECT stock_min FROM erp_settings WHERE id=1")
    ).rows[0];
    let operations: unknown[] = [],
      entries: unknown[] = [],
      payments: unknown[] = [],
      audits: unknown[] = [];
    if (canReadFinance(member.role)) {
      operations = (
        await db.query(
          "SELECT o.*,o.occurred_on::text date FROM erp_operations o ORDER BY o.occurred_on DESC,o.created_at DESC",
        )
      ).rows;
      entries = (
        await db.query(
          "SELECT e.*,e.due_on::text due,COALESCE((SELECT sum(p.amount) FROM erp_payments p WHERE p.entry_id=e.id AND p.voided=false),0)::text paid FROM erp_entries e ORDER BY e.due_on,e.id",
        )
      ).rows;
      payments = (
        await db.query(
          "SELECT p.*,p.paid_on::text date FROM erp_payments p ORDER BY p.paid_on DESC,p.created_at DESC",
        )
      ).rows;
    } else {
      operations = (
        await db.query(
          "SELECT o.*,o.occurred_on::text date FROM erp_operations o WHERE o.kind='sale' AND o.actor=$1 ORDER BY o.occurred_on DESC,o.created_at DESC",
          [member.id],
        )
      ).rows;
    }
    if (member.role === "owner")
      audits = (
        await db.query(
          "SELECT a.id,a.action,a.entity_id,a.detail,a.created_at,u.name FROM erp_audit a JOIN \"user\" u ON u.id=a.actor JOIN erp_members m ON m.user_id=a.actor WHERE NOT (a.action=ANY($1::text[])) AND m.role<>'support' ORDER BY a.created_at DESC LIMIT 100",
          [securityActions],
        )
      ).rows;
    await db.query("COMMIT");
    const customers = await actorPrisma(getPrisma(), member.id, (scoped) =>
      scoped.erp_customers.findMany({
        where:
          member.role === "sales"
            ? {
                OR: [
                  { created_by: member.id },
                  {
                    erp_operations: {
                      some: { actor: member.id, kind: "sale" },
                    },
                  },
                ],
              }
            : {},
        orderBy: { name: "asc" },
      }),
    );
    return {
      member,
      vehicles,
      operations,
      entries,
      payments,
      audits,
      settings,
      customers,
    };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

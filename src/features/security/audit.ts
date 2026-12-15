import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";

export async function securityEvent(
  prisma: PrismaClient,
  actor: string,
  action: string,
) {
  await prisma.$transaction(async (db) => {
    await db.$executeRawUnsafe("SET LOCAL ROLE clarideias_platform");
    await db.erp_audit.create({
      data: { id: randomUUID(), actor, action, entity_id: actor },
    });
  });
}

// Lista explícita: nenhum detalhe de compra, cliente, pagamento ou venda é exposto.
export const securityActions = [
  "company.created",
  "company.updated",
  "team.bootstrap_completed",
  "team.bootstrap_invited",
  "member.provisioned",
  "team.invite_requested",
  "team.invited",
  "team.invite_approve",
  "team.invite_reissue",
  "team.invite_revoke",
  "team.member_updated",
  "team.invite_accepted",
  "security.signed_in",
  "security.sign_in_failed",
  "security.signed_out",
  "security.two_factor_enabled",
  "security.two_factor_disabled",
  "security.backup_codes_renewed",
];
export async function securityHistory(prisma: PrismaClient) {
  return prisma.$transaction(async (db) => {
    await db.$executeRawUnsafe("SET LOCAL ROLE clarideias_platform");
    const rows = await db.erp_audit.findMany({
      where: { action: { in: securityActions } },
      select: {
        id: true,
        action: true,
        entity_id: true,
        created_at: true,
        user: { select: { name: true } },
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      take: 100,
    });
    const targets = rows.map((row) => row.entity_id);
    const [people, invites, companies] = await Promise.all([
      db.user.findMany({
        where: { id: { in: targets } },
        select: { id: true, name: true },
      }),
      db.erp_invitations.findMany({
        where: {
          id: {
            in: targets.filter((id) =>
              /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
                id,
              ),
            ),
          },
        },
        select: { id: true, name: true },
      }),
      db.erp_companies.findMany({
        where: {
          id: { in: targets.filter((id) => /^[a-f0-9-]{36}$/i.test(id)) },
        },
        select: { id: true, name: true },
      }),
    ]);
    const targetNames = new Map(
      [...people, ...invites, ...companies].map((target) => [
        target.id,
        target.name,
      ]),
    );
    return rows.map(({ user, ...row }) => ({
      ...row,
      name: user.name,
      target_name: targetNames.get(row.entity_id) || "",
      detail: {},
    }));
  });
}

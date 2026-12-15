import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Member } from "@/features/admin/roles";
import { companySchema } from "./validation";
import { CompanyAccessError } from "./scope";
async function platform(prisma: PrismaClient, actor: Member) {
  const access = await prisma.erp_members.findUnique({
    where: { user_id: actor.id },
  });
  if (!access?.active || access.role !== "support")
    throw new CompanyAccessError(
      "Somente a administração Clarideias pode gerenciar revendas.",
    );
}
export async function companiesData(prisma: PrismaClient, actor: Member) {
  await platform(prisma, actor);
  return prisma.erp_companies.findMany({
    include: { domains: { select: { hostname: true } } },
    orderBy: { name: "asc" },
  });
}
export async function saveCompany(
  prisma: PrismaClient,
  actor: Member,
  raw: unknown,
) {
  const input = companySchema.parse(raw);
  await platform(prisma, actor);
  return prisma.$transaction(async (db) => {
    const id = input.id || randomUUID();
    const current = input.id
      ? await db.erp_companies.findUnique({ where: { id } })
      : null;
    if (input.id && !current)
      throw new CompanyAccessError("Revenda não encontrada.");
    if (current && current.slug !== input.slug)
      throw new CompanyAccessError(
        "O identificador da integração é permanente.",
      );
    if (!current)
      await db.erp_companies.create({
        data: {
          id,
          name: input.name,
          slug: input.slug,
          public_data: input.publicData,
        },
      });
    else
      await db.erp_companies.update({
        where: { id },
        data: { name: input.name, public_data: input.publicData },
      });
    // Domínios de desenvolvimento permanecem vinculados à instalação migrada.
    await db.erp_company_domains.deleteMany({
      where: {
        company_id: id,
        hostname: { notIn: ["localhost", "127.0.0.1"] },
      },
    });
    if (input.domains.length)
      await db.erp_company_domains.createMany({
        data: [...new Set(input.domains)].map((hostname) => ({
          hostname,
          company_id: id,
        })),
      });
    await db.$executeRaw`SELECT set_config('clarideias.company_id',${id},true)`;
    await db.$executeRawUnsafe("SET LOCAL ROLE clarideias_tenant");
    if (!current)
      await db.erp_settings.create({
        data: { id: 1, company_id: id, stock_min: 3 },
      });
    await db.erp_audit.create({
      data: {
        id: randomUUID(),
        actor: actor.id,
        action: current ? "company.updated" : "company.created",
        entity_id: id,
        company_id: id,
      },
    });
    return { id };
  });
}

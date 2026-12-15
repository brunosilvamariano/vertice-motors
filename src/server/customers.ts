import { actorPrisma } from "@/features/companies/scope";
import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "./prisma";
import type { Member } from "@/features/admin/roles";
import { AccessError } from "./auth";
import {
  customerSchema,
  type CustomerInput,
} from "@/features/customers/validation";
import { BusinessError } from "@/features/admin/service";
export async function saveCustomer(member: Member, raw: CustomerInput) {
  if (member.role === "support")
    throw new AccessError(403, "Seu perfil não tem acesso a clientes.");
  const input = customerSchema.parse(raw),
    prisma = getPrisma();
  return actorPrisma(prisma, member.id, async (db) => {
    const id = input.id || input.requestId;
    const data = {
      name: input.name,
      person_type: input.personType,
      document: input.document || null,
      phone: input.phone,
      email: input.email,
      address: input.address,
      note: input.note,
      archived: input.archived,
      updated_at: new Date(),
    };
    if (input.id) {
      if (!input.revision)
        throw new BusinessError(
          "Atualize o cadastro do cliente antes de salvar.",
        );
      const current = await db.erp_customers.findUnique({ where: { id } });
      if (!current) throw new BusinessError("Cliente não encontrado.");
      if (
        member.role === "sales" &&
        current.created_by !== member.id &&
        !(await db.erp_operations.findFirst({
          where: { customer_id: id, actor: member.id, kind: "sale" },
        }))
      )
        throw new AccessError(403, "Você não tem acesso a este cliente.");
      const changed = await db.erp_customers.updateMany({
        where: { id, revision: input.revision },
        data: { ...data, revision: { increment: 1 } },
      });
      if (changed.count !== 1)
        throw new BusinessError(
          "Este cliente foi alterado por outra pessoa. Atualize antes de salvar.",
        );
    } else
      await db.erp_customers.create({
        data: { id, ...data, created_by: member.id },
      });
    await db.erp_audit.create({
      data: {
        id: randomUUID(),
        actor: member.id,
        action: input.id ? "customer.updated" : "customer.created",
        entity_id: id,
        detail: { archived: input.archived },
      },
    });
    return id;
  });
}

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import type { Member } from "@/features/admin/roles";
import { BusinessError } from "@/features/admin/service";
export class TeamAccessError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const invitationInput = z.object({
  name: z.string().trim().min(3).max(160),
  email: z.email().transform((v) => v.toLowerCase()),
  role: z.enum(["sales", "finance"]),
  companyId: z.uuid().optional(),
});
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function credential() {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    hash: digest(token),
    expires: new Date(Date.now() + 48 * 60 * 60 * 1000),
  };
}
async function event(
  db: Prisma.TransactionClient,
  actor: string,
  action: string,
  id: string,
  detail: Prisma.InputJsonObject = {},
) {
  await db.$executeRawUnsafe("SET LOCAL ROLE clarideias_platform");
  await db.erp_audit.create({
    data: { id: randomUUID(), actor, action, entity_id: id, detail },
  });
  await db.$executeRawUnsafe("SET LOCAL ROLE NONE");
}
async function manager(db: Prisma.TransactionClient, actor: Member) {
  const member = await db.erp_members.findUnique({
    where: { user_id: actor.id },
    include: { company: true },
  });
  if (!member?.active || !["owner", "support"].includes(member.role))
    throw new TeamAccessError(
      403,
      "Somente o proprietário e o administrador de acessos podem gerenciar a equipe.",
    );
  if (member.role !== "support" && !member.company?.active)
    throw new TeamAccessError(403, "Revenda indisponível.");
  return member;
}
export async function teamData(prisma: PrismaClient, actor: Member) {
  return prisma.$transaction(async (db) => {
    const access = await manager(db, actor),
      role = access.role;
    const members = await db.erp_members.findMany({
      where:
        role === "owner"
          ? {
              company_id: access.company_id,
              role: { in: ["sales", "finance"] },
            }
          : {},
      include: {
        user: { select: { name: true, email: true, createdAt: true } },
        company: { select: { name: true } },
      },
      orderBy: { user: { name: "asc" } },
    });
    const invitations = await db.erp_invitations.findMany({
      where:
        role === "owner"
          ? {
              company_id: access.company_id,
              role: { in: ["sales", "finance"] },
            }
          : {},
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        expires_at: true,
        created_at: true,
        company_id: true,
        company: { select: { name: true } },
      },
      orderBy: { created_at: "desc" },
      take: 100,
    });
    return {
      members: members.map((m) => ({
        id: m.user_id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        active: m.active,
        company_id: m.company_id,
        company_name: m.company?.name || "Clarideias · plataforma",
      })),
      invitations,
    };
  });
}
export async function inviteMember(
  prisma: PrismaClient,
  actor: Member,
  raw: unknown,
) {
  const input = invitationInput.parse(raw);
  return prisma.$transaction(async (db) => {
    const access = await manager(db, actor),
      role = access.role;
    const { companyId: requestedCompany, ...staff } = input;
    const companyId = role === "owner" ? access.company_id : requestedCompany;
    const company = companyId
      ? await db.erp_companies.findUnique({ where: { id: companyId } })
      : null;
    if (!company?.active)
      throw new BusinessError("Selecione uma revenda ativa para o convite.");
    if (role === "owner" && requestedCompany && requestedCompany !== companyId)
      throw new TeamAccessError(403, "Revenda não autorizada.");
    if (
      input.email ===
      (await db.user.findUnique({ where: { id: actor.id } }))?.email
    )
      throw new TeamAccessError(
        403,
        "Você não pode criar outro perfil para seu próprio e-mail.",
      );
    if (await db.user.findUnique({ where: { email: input.email } }))
      throw new BusinessError(
        "Este e-mail já possui cadastro. Use os controles do acesso existente.",
      );
    // A administração técnica não recebe credenciais de perfis comerciais.
    const pending = role === "support",
      key = pending ? null : credential(),
      id = randomUUID();
    await db.erp_invitations.create({
      data: {
        id,
        ...staff,
        company_id: companyId,
        status: pending ? "pending" : "ready",
        token_hash: key?.hash,
        expires_at: key?.expires,
        requested_by: actor.id,
        approved_by: pending ? null : actor.id,
      },
    });
    await event(
      db,
      actor.id,
      pending ? "team.invite_requested" : "team.invited",
      id,
      { role: input.role },
    );
    return { id, token: key?.token, expires: key?.expires, pending };
  });
}
export async function manageInvitation(
  prisma: PrismaClient,
  actor: Member,
  raw: unknown,
) {
  const input = z
    .object({ id: z.uuid(), action: z.enum(["approve", "reissue", "revoke"]) })
    .parse(raw);
  return prisma.$transaction(async (db) => {
    const access = await manager(db, actor),
      role = access.role;
    await db.$queryRaw`SELECT id FROM erp_invitations WHERE id=${input.id}::uuid FOR UPDATE`;
    const invite = await db.erp_invitations.findUnique({
      where: { id: input.id },
    });
    if (!invite || !["pending", "ready"].includes(invite.status))
      throw new BusinessError("Convite indisponível ou já utilizado.");
    if (role === "owner" && invite.company_id !== access.company_id)
      throw new TeamAccessError(403, "Convite indisponível.");
    if (["owner", "support"].includes(invite.role))
      throw new TeamAccessError(
        403,
        "Acesso inicial deve ser administrado pelo terminal responsável.",
      );
    if (input.action === "revoke" && role !== "support")
      throw new TeamAccessError(
        403,
        "Revogar acessos é responsabilidade do administrador de acessos.",
      );
    if (input.action !== "revoke" && role !== "owner")
      throw new TeamAccessError(
        403,
        "Somente o proprietário pode aprovar convites e receber links de ativação.",
      );
    if (input.action === "approve" && invite.status !== "pending")
      throw new BusinessError("Este convite já foi aprovado.");
    if (input.action === "reissue" && invite.status !== "ready")
      throw new BusinessError("O convite aguarda aprovação do proprietário.");
    const key = input.action === "revoke" ? null : credential();
    await db.erp_invitations.update({
      where: { id: invite.id },
      data: {
        status: key ? "ready" : "revoked",
        token_hash: key?.hash || null,
        expires_at: key?.expires || null,
        ...(key ? { approved_by: actor.id } : {}),
      },
    });
    await event(db, actor.id, `team.invite_${input.action}`, invite.id, {
      role: invite.role,
    });
    return { id: invite.id, token: key?.token, expires: key?.expires };
  });
}
export async function updateMember(
  prisma: PrismaClient,
  actor: Member,
  raw: unknown,
) {
  const input = z
    .object({
      id: z.string().min(1).max(100),
      active: z.boolean(),
      role: z.enum(["sales", "finance", "owner"]),
    })
    .parse(raw);
  return prisma.$transaction(async (db) => {
    const ownRole = await manager(db, actor);
    if (ownRole.role !== "support")
      throw new TeamAccessError(
        403,
        "Somente o administrador de acessos pode bloquear ou reativar contas.",
      );
    await db.$queryRaw`SELECT user_id FROM erp_members WHERE user_id=${input.id} FOR UPDATE`;
    const target = await db.erp_members.findUnique({
      where: { user_id: input.id },
    });
    if (!target) throw new BusinessError("Funcionário não encontrado.");
    if (input.id === actor.id || target.role === "support")
      throw new TeamAccessError(
        403,
        "O acesso técnico é protegido e só pode ser administrado pelo terminal responsável.",
      );
    if (input.role !== target.role)
      throw new TeamAccessError(
        403,
        "Bloquear ou reativar uma conta não permite alterar seu perfil.",
      );
    if (
      input.active &&
      !(await db.account.findFirst({
        where: { userId: input.id, providerId: "credential" },
      }))
    )
      throw new BusinessError(
        "Este funcionário ainda precisa ativar o convite.",
      );
    await db.erp_members.update({
      where: { user_id: input.id },
      data: { active: input.active, role: input.role },
    });
    await db.session.deleteMany({ where: { userId: input.id } });
    await event(db, actor.id, "team.member_updated", input.id, {
      active: input.active,
      role: input.role,
    });
    return { ok: true };
  });
}
export async function inspectInvitation(prisma: PrismaClient, token: string) {
  const invite = await prisma.erp_invitations.findUnique({
    where: { token_hash: digest(token) },
    select: {
      name: true,
      email: true,
      role: true,
      status: true,
      expires_at: true,
      company: { select: { active: true } },
    },
  });
  if (
    !invite ||
    invite.status !== "ready" ||
    !invite.expires_at ||
    invite.expires_at < new Date() ||
    (invite.role !== "support" && !invite.company?.active)
  )
    throw new BusinessError(
      "Link inválido, expirado ou já utilizado. Solicite um novo convite.",
    );
  return { name: invite.name, email: invite.email, role: invite.role };
}
export async function acceptInvitation(prisma: PrismaClient, raw: unknown) {
  const input = z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      password: z.string().min(12).max(128),
    })
    .parse(raw);
  const password = await hashPassword(input.password);
  return prisma.$transaction(async (db) => {
    const hash = digest(input.token);
    await db.$queryRaw`SELECT id FROM erp_invitations WHERE token_hash=${hash} FOR UPDATE`;
    const invite = await db.erp_invitations.findUnique({
      where: { token_hash: hash },
      include: { company: true },
    });
    if (
      !invite ||
      invite.status !== "ready" ||
      !invite.expires_at ||
      invite.expires_at < new Date() ||
      (invite.role !== "support" && !invite.company?.active)
    )
      throw new BusinessError("Link inválido, expirado ou já utilizado.");
    let person = await db.user.findUnique({ where: { email: invite.email } });
    if (person) {
      if (await db.account.findFirst({ where: { userId: person.id } }))
        throw new BusinessError(
          "Este acesso já foi ativado. Entre com sua senha.",
        );
      const stub = await db.erp_members.findUnique({
        where: { user_id: person.id },
      });
      if (
        !stub ||
        stub.active ||
        stub.role !== invite.role ||
        stub.company_id !== invite.company_id
      )
        throw new BusinessError(
          "O cadastro deste convite precisa ser conferido pelo administrador.",
        );
    } else
      person = await db.user.create({
        data: {
          id: randomUUID(),
          name: invite.name,
          email: invite.email,
          emailVerified: false,
          updatedAt: new Date(),
        },
      });
    await db.account.create({
      data: {
        id: randomUUID(),
        accountId: person.id,
        providerId: "credential",
        userId: person.id,
        password,
        updatedAt: new Date(),
      },
    });
    await db.erp_members.upsert({
      where: { user_id: person.id },
      create: {
        user_id: person.id,
        role: invite.role,
        active: true,
        company_id: invite.company_id,
      },
      update: {
        role: invite.role,
        active: true,
        company_id: invite.company_id,
      },
    });
    await db.erp_invitations.update({
      where: { id: invite.id },
      data: { status: "accepted", token_hash: null, accepted_at: new Date() },
    });
    await event(db, person.id, "team.invite_accepted", person.id, {
      role: invite.role,
    });
    return { ok: true };
  });
}
export async function bootstrapInvite(prisma: PrismaClient, raw: unknown) {
  const input = z
    .object({
      name: z.string().trim().min(3).max(160),
      email: z.email().transform((v) => v.toLowerCase()),
      role: z.enum(["owner", "support"]),
      companyId: z.uuid().optional(),
    })
    .parse(raw);
  return prisma.$transaction(async (db) => {
    const companyId = input.role === "support" ? null : input.companyId;
    if (
      input.role !== "support" &&
      (!companyId ||
        !(await db.erp_companies.findUnique({ where: { id: companyId } }))
          ?.active)
    )
      throw new BusinessError(
        "Selecione uma revenda ativa para o proprietário.",
      );
    let person = await db.user.findUnique({ where: { email: input.email } });
    if (person) {
      const member = await db.erp_members.findUnique({
        where: { user_id: person.id },
      });
      if (
        !member ||
        member.active ||
        member.role !== input.role ||
        member.company_id !== companyId ||
        (await db.account.findFirst({ where: { userId: person.id } }))
      )
        throw new BusinessError(
          "Este e-mail já tem acesso configurado. O comando inicial não altera contas ativadas.",
        );
      await db.erp_invitations.updateMany({
        where: { email: input.email, status: { in: ["ready", "pending"] } },
        data: { status: "revoked", token_hash: null },
      });
    } else
      person = await db.user.create({
        data: {
          id: randomUUID(),
          name: input.name,
          email: input.email,
          emailVerified: false,
          updatedAt: new Date(),
        },
      });
    await db.erp_members.upsert({
      where: { user_id: person.id },
      update: {},
      create: {
        user_id: person.id,
        role: input.role,
        company_id: companyId,
        active: false,
      },
    });
    const key = credential(),
      id = randomUUID();
    await db.erp_invitations.create({
      data: {
        id,
        name: input.name,
        email: input.email,
        role: input.role,
        company_id: companyId,
        status: "ready",
        token_hash: key.hash,
        expires_at: key.expires,
        requested_by: person.id,
        approved_by: person.id,
      },
    });
    await event(db, person.id, "team.bootstrap_invited", person.id, {
      role: input.role,
    });
    return { id, token: key.token, expires: key.expires };
  });
}

// Uso exclusivo do terminal com credenciais do servidor. Não expor em rotas HTTP.
export async function bootstrapAccess(prisma: PrismaClient, raw: unknown) {
  const input = z
    .object({
      name: z.string().trim().min(3).max(160),
      email: z.email().transform((v) => v.toLowerCase()),
      role: z.enum(["owner", "support"]),
      companyId: z.uuid().optional(),
      password: z.string().min(12).max(128),
    })
    .parse(raw);
  const password = await hashPassword(input.password);
  return prisma.$transaction(async (db) => {
    const companyId = input.role === "support" ? null : input.companyId;
    if (
      input.role !== "support" &&
      (!companyId ||
        !(await db.erp_companies.findUnique({ where: { id: companyId } }))
          ?.active)
    )
      throw new BusinessError(
        "Selecione uma revenda ativa para o proprietário.",
      );
    // Mesma ordem de bloqueio da ativação: convite antes do usuário.
    await db.$queryRaw`SELECT id FROM erp_invitations WHERE email=${input.email} ORDER BY id FOR UPDATE`;
    await db.$queryRaw`SELECT id FROM "user" WHERE email=${input.email} FOR UPDATE`;
    let person = await db.user.findUnique({ where: { email: input.email } });
    if (person) {
      const member = await db.erp_members.findUnique({
        where: { user_id: person.id },
      });
      if (
        !member ||
        member.active ||
        member.role !== input.role ||
        member.company_id !== companyId ||
        (await db.account.findFirst({ where: { userId: person.id } }))
      )
        throw new BusinessError(
          "Este e-mail já possui acesso ativado ou outro perfil. A criação inicial não altera contas existentes.",
        );
    } else
      person = await db.user.create({
        data: {
          id: randomUUID(),
          name: input.name,
          email: input.email,
          emailVerified: false,
          updatedAt: new Date(),
        },
      });
    await db.user.update({
      where: { id: person.id },
      data: { name: input.name, updatedAt: new Date() },
    });
    await db.account.create({
      data: {
        id: randomUUID(),
        accountId: person.id,
        providerId: "credential",
        userId: person.id,
        password,
        updatedAt: new Date(),
      },
    });
    await db.erp_members.upsert({
      where: { user_id: person.id },
      create: {
        user_id: person.id,
        role: input.role,
        active: true,
        company_id: companyId,
      },
      update: { active: true },
    });
    await db.erp_invitations.updateMany({
      where: { email: input.email, status: { in: ["pending", "ready"] } },
      data: { status: "revoked", token_hash: null },
    });
    await event(db, person.id, "team.bootstrap_completed", person.id, {
      role: input.role,
    });
    return { id: person.id };
  });
}

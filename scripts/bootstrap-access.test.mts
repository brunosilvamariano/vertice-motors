import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { verifyPassword } from "better-auth/crypto";
import {
  bootstrapAccess,
  bootstrapInvite,
  inspectInvitation,
} from "../src/features/team/service";
if (
  !process.env.DATABASE_URL ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error("Teste exclusivo do banco local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) }),
  emails: string[] = [];
try {
  for (const role of ["owner", "support"] as const) {
    const email = `${randomUUID()}@vertice.test`,
      password = randomUUID();
    emails.push(email);
    const input = {
      name: "Teste inicial por terminal",
      email,
      role,
      password,
      companyId:
        role === "owner" ? "00000000-0000-4000-8000-000000000001" : undefined,
    };
    const created = await bootstrapAccess(prisma, input);
    const member = await prisma.erp_members.findUniqueOrThrow({
      where: { user_id: created.id },
    });
    const account = await prisma.account.findFirstOrThrow({
      where: { userId: created.id, providerId: "credential" },
    });
    assert.equal(member.active, true);
    assert.equal(member.role, role);
    assert.notEqual(account.password, password);
    assert.ok(await verifyPassword({ hash: account.password!, password }));
    await assert.rejects(
      () => bootstrapAccess(prisma, { ...input, password: randomUUID() }),
      /já possui acesso ativado/,
    );
    assert.equal(
      (await prisma.account.findFirstOrThrow({ where: { id: account.id } }))
        .password,
      account.password,
    );
  }
  const email = `${randomUUID()}@vertice.test`;
  emails.push(email);
  const input = { name: "Teste de convite pendente", email, role: "support" };
  const invite = await bootstrapInvite(prisma, input);
  await assert.rejects(
    () =>
      bootstrapAccess(prisma, {
        ...input,
        role: "owner",
        companyId: "00000000-0000-4000-8000-000000000001",
        password: randomUUID(),
      }),
    /outro perfil/,
  );
  await assert.rejects(() =>
    bootstrapAccess(prisma, { ...input, password: "curta" }),
  );
  await bootstrapAccess(prisma, { ...input, password: randomUUID() });
  await assert.rejects(
    () => inspectInvitation(prisma, invite.token),
    /inválido/,
  );
  assert.equal(
    (
      await prisma.erp_invitations.findUniqueOrThrow({
        where: { id: invite.id },
      })
    ).status,
    "revoked",
  );
  console.log(
    "Acesso pelo terminal validado: dono e administrador ativos, senha com hash, proteção de contas existentes e invalidação dos links pendentes.",
  );
} finally {
  const people = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: { id: true },
    }),
    ids = people.map((p) => p.id);
  await prisma.erp_audit.deleteMany({ where: { actor: { in: ids } } });
  await prisma.erp_invitations.deleteMany({ where: { email: { in: emails } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
  await pool.end();
}

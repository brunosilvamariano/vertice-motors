import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { bootstrapInvite } from "../src/features/team/service";
const terminal = createInterface({ input: stdin, output: stdout });
try {
  const name =
    process.env.ERP_USER_NAME || (await terminal.question("Nome completo: "));
  const email =
    process.env.ERP_USER_EMAIL ||
    (await terminal.question("E-mail de acesso: "));
  const choice =
    process.env.ERP_USER_ROLE ||
    (await terminal.question(
      "Perfil inicial: 1 = seu administrador de acessos | 2 = dono: ",
    ));
  const role = choice === "1" ? "support" : choice === "2" ? "owner" : choice;
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_URL)
    throw new Error(
      "Execute a configuração local ou preencha DATABASE_URL e BETTER_AUTH_URL.",
    );
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const invitation = await bootstrapInvite(prisma, { name, email, role });
    console.log(
      "\nAcesso preparado. A pessoa define a própria senha pelo link abaixo.",
    );
    console.log(
      `${process.env.BETTER_AUTH_URL}/admin/ativar#token=${invitation.token}`,
    );
    console.log(
      `Link de uso único. Validade: ${invitation.expires.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}. Compartilhe somente com o titular.`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
} finally {
  terminal.close();
}

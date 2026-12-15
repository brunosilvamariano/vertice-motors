import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { bootstrapInvite } from "../src/features/team/service";
import { ZodError } from "zod";
import { BusinessError } from "../src/features/admin/service";
import { readBootstrapRole } from "./lib/bootstrap-role";
const terminal = createInterface({ input: stdin, output: stdout });
try {
  const name =
    process.env.ERP_USER_NAME || (await terminal.question("Nome completo: "));
  const email =
    process.env.ERP_USER_EMAIL ||
    (await terminal.question("E-mail de acesso: "));
  const role = await readBootstrapRole(
    () =>
      terminal.question(
        "Escolha o perfil (digite o número): 1 = administrador de acessos | 2 = dono: ",
      ),
    (message) => console.log(`\n${message}\n`),
    process.env.ERP_USER_ROLE,
  );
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
} catch (error) {
  if (error instanceof ZodError) {
    console.error(
      "Não foi possível preparar o acesso. Confira o nome (mínimo de 3 caracteres) e informe um e-mail válido.",
    );
  } else if (error instanceof BusinessError) {
    console.error(error.message);
  } else {
    const code = (error as { code?: string })?.code;
    console.error(
      code === "ERR_USE_AFTER_CLOSE"
        ? "Entrada encerrada. Execute novamente o comando para continuar."
        : "Não foi possível preparar o acesso. Confira as configurações e se o banco está iniciado (npm run db:up).",
    );
  }
  process.exitCode = 1;
} finally {
  terminal.close();
}

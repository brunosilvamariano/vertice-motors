import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { bootstrapInvite, bootstrapAccess } from "../src/features/team/service";
import passwordPrompt from "@inquirer/password";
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
    let companyId: string | undefined;
    if (role === "owner") {
      const companies = await prisma.erp_companies.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
      });
      if (!companies.length)
        throw new BusinessError(
          "Cadastre primeiro a revenda no painel Clarideias.",
        );
      if (process.env.ERP_COMPANY_ID) companyId = process.env.ERP_COMPANY_ID;
      else if (companies.length === 1) {
        companyId = companies[0].id;
        console.log(`Revenda: ${companies[0].name}`);
      } else {
        companies.forEach((company, index) =>
          console.log(`${index + 1} = ${company.name}`),
        );
        const answer = await terminal.question(
          "Escolha a revenda pelo número: ",
        );
        companyId = companies[Number(answer) - 1]?.id;
      }
      if (!companies.some((company) => company.id === companyId))
        throw new BusinessError(
          "Revenda inválida. Execute novamente e selecione uma opção da lista.",
        );
    }
    if (!process.argv.includes("--invite")) {
      terminal.close();
      if (!stdin.isTTY)
        throw new BusinessError(
          "Abra um terminal interativo para definir a senha com digitação oculta. Para criar somente um convite, use npm run erp:bootstrap -- --invite.",
        );
      const password = await passwordPrompt({
        message: "Crie sua senha (mínimo de 12 caracteres):",
        mask: "*",
        toggleMask: false,
        validate: (value) =>
          (value.length >= 12 && value.length <= 128) ||
          "Use de 12 a 128 caracteres.",
      });
      await passwordPrompt({
        message: "Repita sua senha:",
        mask: "*",
        toggleMask: false,
        validate: (value) =>
          value === password || "As senhas precisam ser iguais.",
      });
      await bootstrapAccess(prisma, { name, email, role, password, companyId });
      console.log(
        "\nAcesso criado e ativado. Sua senha não foi exibida e foi armazenada somente como hash.",
      );
      console.log(
        `Entre com seu e-mail e senha em: ${process.env.BETTER_AUTH_URL}/admin/entrar`,
      );
      console.log("Não é necessário abrir link de ativação.");
    } else {
      const invitation = await bootstrapInvite(prisma, {
        name,
        email,
        role,
        companyId,
      });
      console.log(
        "\nAcesso preparado. A pessoa define a própria senha pelo link abaixo.",
      );
      console.log(
        `${process.env.BETTER_AUTH_URL}/admin/ativar#token=${invitation.token}`,
      );
      console.log(
        `Link de uso único. Validade: ${invitation.expires.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}. Compartilhe somente com o titular.`,
      );
    }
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
  } else if ((error as { name?: string })?.name === "ExitPromptError") {
    console.error("Cadastro cancelado. Nenhuma senha foi salva.");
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

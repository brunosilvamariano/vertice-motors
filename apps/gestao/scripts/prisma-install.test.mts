import { prismaCli } from "./lib/prisma-cli";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Pool } from "pg";
if (
  !process.env.DATABASE_URL ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error("Teste exclusivo do PostgreSQL local.");
const root = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 }),
  name = `vertice_install_${randomUUID().replaceAll("-", "")}`;
const url = new URL(process.env.DATABASE_URL);
url.pathname = `/${name}`;
await root.query(`CREATE DATABASE "${name}"`);
let pool: Pool | undefined;
try {
  const output = execFileSync(
    process.execPath,
    [prismaCli, "migrate", "deploy"],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        DATABASE_URL: url.toString(),
        DIRECT_DATABASE_URL: url.toString(),
      },
    },
  );
  assert.ok(output.includes("successfully applied"));
  pool = new Pool({ connectionString: url.toString(), max: 1 });
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int n FROM _prisma_migrations WHERE finished_at IS NOT NULL",
      )
    ).rows[0].n,
    5,
  );
  assert.equal(
    (await pool.query("SELECT stock_min FROM erp_settings WHERE id=1")).rows[0]
      .stock_min,
    3,
  );
  const tables = (
    await pool.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public'",
    )
  ).rows.map((r) => r.tablename);
  for (const table of [
    "user",
    "account",
    "session",
    "twoFactor",
    "erp_customers",
    "erp_invitations",
    "erp_members",
    "erp_operations",
  ])
    assert.ok(tables.includes(table));
  const indexes = (
    await pool.query(
      "SELECT indexname FROM pg_indexes WHERE schemaname='public'",
    )
  ).rows.map((r) => r.indexname);
  for (const index of [
    "erp_one_purchase",
    "erp_unique_plate",
    "erp_unique_vin",
    "erp_pending_invite_email",
  ])
    assert.ok(indexes.includes(index));
  const constraints = (
    await pool.query(
      "SELECT conname FROM pg_constraint WHERE contype='c' AND connamespace='public'::regnamespace",
    )
  ).rows.map((r) => r.conname);
  assert.ok(constraints.includes("erp_members_role_check"));
  assert.ok(constraints.includes("erp_operations_amount_check"));
  console.log(
    "Instalação Prisma em banco vazio validada: cinco migrações, isolamento multiempresa e MFA, tabelas, parâmetros, restrições e índices preservados.",
  );
} finally {
  await pool?.end();
  await root.query(`DROP DATABASE "${name}"`);
  await root.end();
}

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Pool } from "pg";
const base = process.env.BETTER_AUTH_URL!;
if (
  !base ||
  !process.env.DATABASE_URL ||
  ![base, process.env.DATABASE_URL].every((url) =>
    ["localhost", "127.0.0.1"].includes(new URL(url).hostname),
  )
)
  throw new Error("Teste exclusivo do ambiente local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 }),
  emails: string[] = [];
const command = (email: string, role: string) =>
  execFileSync(
    process.execPath,
    [
      "--env-file=.env.local",
      "--import",
      "tsx",
      "scripts/erp-bootstrap.mts",
      "--invite",
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        ERP_USER_NAME: `Teste inicial ${role}`,
        ERP_USER_EMAIL: email,
        ERP_USER_ROLE: role,
        ERP_COMPANY_ID: "00000000-0000-4000-8000-000000000001",
      },
    },
  );
const inspect = (token: string) =>
  fetch(base + "/api/activation", {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "inspect", token }),
  });
try {
  for (const role of ["owner", "support"]) {
    const email = `${randomUUID()}@vertice.test`;
    emails.push(email);
    const first = command(email, role),
      key = first.match(/#token=([a-f0-9]{64})/)?.[1];
    assert.ok(key);
    assert.ok(!first.includes("ERP_USER_PASSWORD"));
    assert.equal((await inspect(key)).status, 200);
    const second = command(email, role),
      newKey = second.match(/#token=([a-f0-9]{64})/)?.[1];
    assert.ok(newKey);
    assert.notEqual(key, newKey);
    assert.equal((await inspect(key)).status, 409);
    assert.equal((await inspect(newKey)).status, 200);
    const member = (
      await pool.query(
        'SELECT m.role,m.active FROM erp_members m JOIN "user" u ON u.id=m.user_id WHERE u.email=$1',
        [email],
      )
    ).rows[0];
    assert.equal(member.role, role);
    assert.equal(member.active, false);
  }
  console.log(
    "Comando inicial validado para administrador e dono: convites por terminal, sem senha padrão, renovação invalida o link antigo.",
  );
} finally {
  const ids = (
    await pool.query('SELECT id FROM "user" WHERE email=ANY($1::text[])', [
      emails,
    ])
  ).rows.map((r) => r.id);
  await pool.query("DELETE FROM erp_audit WHERE actor=ANY($1::text[])", [ids]);
  await pool.query("DELETE FROM erp_invitations WHERE email=ANY($1::text[])", [
    emails,
  ]);
  await pool.query('DELETE FROM "user" WHERE id=ANY($1::text[])', [ids]);
  await pool.end();
}

import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";
const base = process.env.BETTER_AUTH_URL!;
if (
  !base ||
  !process.env.DATABASE_URL ||
  ![base, process.env.DATABASE_URL].every((url) =>
    ["localhost", "127.0.0.1"].includes(new URL(url).hostname),
  )
)
  throw new Error("Teste exclusivo do ambiente local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const id = randomUUID(),
  email = `${id}@vertice.test`,
  password = randomUUID() + randomUUID();
let checks = 0;
class Client {
  ip = `127.252.${parseInt(randomUUID().slice(0, 2), 16)}.${parseInt(randomUUID().slice(0, 2), 16)}`;
  cookies = new Map<string, string>();
  async request(path: string, body?: unknown, origin = base) {
    const response = await fetch(base + path, {
      method: body === undefined ? "GET" : "POST",
      redirect: "manual",
      headers: {
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
        Origin: origin,
        "Content-Type": "application/json",
        "x-forwarded-for": this.ip,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const part = cookie.split(";")[0],
        index = part.indexOf("="),
        key = part.slice(0, index),
        value = part.slice(index + 1);
      if (value) this.cookies.set(key, value);
      else this.cookies.delete(key);
    }
    return response;
  }
}
async function status(response: Response, expected: number) {
  assert.equal(
    response.status,
    expected,
    `Status inesperado em ${new URL(response.url).pathname}`,
  );
  checks++;
  return response.json();
}
function totp(secret: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of secret.toUpperCase().replace(/=+$/, ""))
    bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const bytes = [];
  for (let offset = 0; offset + 8 <= bits.length; offset += 8)
    bytes.push(parseInt(bits.slice(offset, offset + 8), 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac("sha1", Buffer.from(bytes))
    .update(counter)
    .digest();
  const offset = digest[19] & 15;
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000)
    .toString()
    .padStart(6, "0");
}
try {
  await pool.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","updatedAt") VALUES($1,$2,$3,false,now())',
    [id, "Teste segurança local", email],
  );
  await pool.query(
    'INSERT INTO account(id,"accountId","providerId","userId",password,"updatedAt") VALUES($1,$2,\'credential\',$2,$3,now())',
    [randomUUID(), id, await hashPassword(password)],
  );
  await pool.query(
    "INSERT INTO erp_members(user_id,role) VALUES($1,'support')",
    [id],
  );
  const client = new Client();
  await status(
    await client.request("/api/auth/sign-in/email", {
      email,
      password: "senha-incorreta",
    }),
    401,
  );
  const signed = await client.request("/api/auth/sign-in/email", {
    email,
    password,
  });
  assert.ok(
    signed.headers.getSetCookie().some((cookie) => /httponly/i.test(cookie)),
  );
  checks++;
  await status(signed, 200);
  const start = await status(
    await client.request("/api/auth/two-factor/enable", {
      password,
      method: "totp",
    }),
    200,
  );
  assert.equal(
    (
      await pool.query('SELECT "twoFactorEnabled" FROM "user" WHERE id=$1', [
        id,
      ])
    ).rows[0].twoFactorEnabled,
    false,
  );
  checks++;
  const secret = new URL(start.totpURI).searchParams.get("secret")!;
  const encrypted = (
    await pool.query(
      'SELECT secret,"backupCodes" FROM "twoFactor" WHERE "userId"=$1',
      [id],
    )
  ).rows[0];
  assert.notEqual(encrypted.secret, secret);
  assert.ok(!encrypted.backupCodes.includes(start.backupCodes[0]));
  checks += 2;
  await status(
    await client.request("/api/auth/two-factor/verify-totp", {
      code: totp(secret),
      trustDevice: false,
    }),
    200,
  );
  assert.equal(
    (
      await pool.query('SELECT "twoFactorEnabled" FROM "user" WHERE id=$1', [
        id,
      ])
    ).rows[0].twoFactorEnabled,
    true,
  );
  checks++;
  await status(await client.request("/api/auth/sign-out", {}), 200);
  await status(await client.request("/api/admin/data"), 401);
  const beforeChallenge = Number(
    (
      await pool.query(
        "SELECT count(*) FROM erp_audit WHERE actor=$1 AND action='security.signed_in'",
        [id],
      )
    ).rows[0].count,
  );
  const login = await status(
    await client.request("/api/auth/sign-in/email", { email, password }),
    200,
  );
  assert.equal(login.twoFactorRedirect, true);
  checks++;
  assert.equal(
    Number(
      (
        await pool.query(
          "SELECT count(*) FROM erp_audit WHERE actor=$1 AND action='security.signed_in'",
          [id],
        )
      ).rows[0].count,
    ),
    beforeChallenge,
  );
  checks++;
  await status(await client.request("/api/admin/data"), 401);
  await status(
    await client.request("/api/auth/two-factor/verify-totp", {
      code: "invalid",
    }),
    401,
  );
  await status(
    await client.request("/api/auth/two-factor/verify-totp", {
      code: totp(secret),
      trustDevice: false,
    }),
    200,
  );
  const data = await status(await client.request("/api/admin/data"), 200);
  assert.ok(
    data.audits.some(
      (row: { action: string }) => row.action === "security.signed_in",
    ),
  );
  assert.ok(
    data.audits.some(
      (row: { action: string }) => row.action === "security.sign_in_failed",
    ),
  );
  checks += 2;
  assert.ok(
    data.audits.some(
      (row: { action: string }) => row.action === "security.signed_out",
    ),
  );
  checks++;
  await status(await client.request("/api/auth/sign-out", {}), 200);
  await status(
    await client.request("/api/auth/sign-in/email", { email, password }),
    200,
  );
  await status(
    await client.request("/api/auth/two-factor/verify-backup-code", {
      code: start.backupCodes[0],
      trustDevice: false,
    }),
    200,
  );
  await status(await client.request("/api/admin/data"), 200);
  await status(await client.request("/api/auth/sign-out", {}), 200);
  await status(
    await client.request("/api/auth/sign-in/email", { email, password }),
    200,
  );
  await status(
    await client.request("/api/auth/two-factor/verify-backup-code", {
      code: start.backupCodes[0],
      trustDevice: false,
    }),
    401,
  );
  await status(
    await client.request("/api/auth/two-factor/verify-totp", {
      code: totp(secret),
      trustDevice: false,
    }),
    200,
  );
  await status(
    await client.request(
      "/api/auth/two-factor/disable",
      { password },
      "https://origem-invalida.test",
    ),
    403,
  );
  await status(
    await client.request("/api/auth/two-factor/disable", {
      password: "incorreta",
    }),
    400,
  );
  await status(
    await client.request("/api/auth/two-factor/disable", { password }),
    200,
  );
  assert.equal(
    (
      await pool.query('SELECT "twoFactorEnabled" FROM "user" WHERE id=$1', [
        id,
      ])
    ).rows[0].twoFactorEnabled,
    false,
  );
  checks++;
  const headers = await fetch(base + "/admin/entrar");
  assert.equal(headers.headers.get("x-frame-options"), "DENY");
  assert.equal(headers.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(headers.headers.get("referrer-policy"), "no-referrer");
  checks += 3;
  const attacker = new Client();
  for (let i = 0; i < 10; i++)
    await status(
      await attacker.request("/api/auth/sign-in/email", {
        email,
        password: "incorreta",
      }),
      401,
    );
  await status(
    await attacker.request("/api/auth/sign-in/email", {
      email,
      password: "incorreta",
    }),
    429,
  );
  console.log(
    `Segurança: ${checks} verificações passaram: MFA real, senha insuficiente após ativação, códigos de uso único, chaves cifradas, auditoria, cookies e origem.`,
  );
} finally {
  await pool.query("DELETE FROM erp_audit WHERE actor=$1", [id]);
  await pool.query('DELETE FROM "user" WHERE id=$1', [id]);
  await pool.end();
}

import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";
import { today } from "../src/features/admin/domain";
import { validDocument } from "../src/features/customers/validation";
const base = process.env.BETTER_AUTH_URL!;
if (
  !base ||
  !process.env.DATABASE_URL ||
  ![base, process.env.DATABASE_URL].every((url) =>
    ["localhost", "127.0.0.1"].includes(new URL(url).hostname),
  )
)
  throw new Error("Teste exclusivo do ambiente local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
const ids: string[] = [],
  emails: string[] = [],
  vehicles: string[] = [];
let checks = 0;
const testIp = `127.252.${parseInt(randomUUID().slice(0, 2), 16)}.${parseInt(randomUUID().slice(0, 2), 16)}`;
async function api(path: string, method = "GET", cookie = "", body?: unknown) {
  return fetch(base + path, {
    method,
    headers: {
      "x-forwarded-for": testIp,
      ...(cookie ? { Cookie: cookie } : {}),
      ...(method === "POST"
        ? { Origin: base, "Content-Type": "application/json" }
        : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
}
async function expect(response: Response, status: number) {
  assert.equal(response.status, status, await response.clone().text());
  checks++;
  return response.json();
}
function token(link: string) {
  return new URLSearchParams(new URL(link).hash.slice(1)).get("token")!;
}
async function login(email: string, password: string) {
  const r = await api("/api/auth/sign-in/email", "POST", "", {
    email,
    password,
  });
  await expect(r, 200);
  return r.headers
    .getSetCookie()
    .map((x) => x.split(";")[0])
    .join("; ");
}
async function user(role: string) {
  const id = randomUUID(),
    email = `${id}@vertice.test`,
    password = randomUUID();
  ids.push(id);
  emails.push(email);
  await pool.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","createdAt","updatedAt") VALUES($1,$2,$3,false,now(),now())',
    [id, `Teste ${role}`, email],
  );
  await pool.query(
    'INSERT INTO account(id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES($1,$2,\'credential\',$2,$3,now(),now())',
    [randomUUID(), id, await hashPassword(password)],
  );
  await pool.query(
    "INSERT INTO erp_members(user_id,role,company_id) VALUES($1,$2,CASE WHEN $2='support' THEN NULL ELSE '00000000-0000-4000-8000-000000000001'::uuid END)",
    [id, role],
  );
  return { id, email, password, cookie: await login(email, password) };
}
try {
  const owner = await user("owner"),
    support = await user("support"),
    sales = await user("sales");
  const limited = await expect(
    await api("/api/admin/data", "GET", support.cookie),
    200,
  );
  for (const key of [
    "vehicles",
    "customers",
    "operations",
    "entries",
    "payments",
  ]) {
    assert.equal(limited[key].length, 0);
    checks++;
  }
  for (const resource of [
    "vehicles",
    "customers",
    "operations",
    "payments",
    "settings",
  ])
    await expect(
      await api(`/api/admin/${resource}`, "POST", support.cookie, {}),
      403,
    );
  await expect(await api("/api/team", "GET", sales.cookie), 403);
  await expect(await api("/api/team", "GET", support.cookie), 200);
  const visibleTeam = await expect(
    await api("/api/team", "GET", owner.cookie),
    200,
  );
  assert.ok(
    visibleTeam.members.every((m: { role: string }) =>
      ["sales", "finance"].includes(m.role),
    ),
  );
  assert.ok(
    visibleTeam.invitations.every((m: { role: string }) =>
      ["sales", "finance"].includes(m.role),
    ),
  );
  assert.ok(
    limited.audits.every(
      (a: { action: string }) =>
        a.action.startsWith("team.") ||
        a.action.startsWith("security.") ||
        a.action === "member.provisioned",
    ),
  );
  checks += 3;
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "invite",
      companyId: "00000000-0000-4000-8000-000000000001",
      name: "Tentativa perfil protegido",
      email: `${randomUUID()}@vertice.test`,
      role: "owner",
    }),
    400,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: support.id,
      role: "sales",
      active: false,
    }),
    403,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: owner.id,
      role: "sales",
      active: false,
    }),
    403,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "invite",
      companyId: "00000000-0000-4000-8000-000000000001",
      name: "Próprio administrador",
      email: support.email,
      role: "sales",
    }),
    403,
  );
  const email = `${randomUUID()}@vertice.test`;
  emails.push(email);
  const pending = await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "invite",
      companyId: "00000000-0000-4000-8000-000000000001",
      name: "Financeiro convidado",
      email,
      role: "finance",
    }),
    200,
  );
  assert.equal(pending.pending, true);
  assert.ok(!pending.activationUrl);
  checks += 2;
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "approve",
      id: pending.id,
    }),
    403,
  );
  const approved = await expect(
    await api("/api/team", "POST", owner.cookie, {
      action: "approve",
      id: pending.id,
    }),
    200,
  );
  const key = token(approved.activationUrl),
    stored = (
      await pool.query("SELECT token_hash FROM erp_invitations WHERE id=$1", [
        pending.id,
      ])
    ).rows[0];
  assert.equal(
    stored.token_hash,
    createHash("sha256").update(key).digest("hex"),
  );
  assert.notEqual(stored.token_hash, key);
  checks += 2;
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "reissue",
      id: pending.id,
    }),
    403,
  );
  const listing = JSON.stringify(
    await expect(await api("/api/team", "GET", support.cookie), 200),
  );
  assert.ok(!listing.includes(key));
  assert.ok(!listing.includes(stored.token_hash));
  checks += 2;
  const password = randomUUID() + randomUUID();
  const accepts = await Promise.all([
    api("/api/activation", "POST", "", {
      action: "accept",
      token: key,
      password,
    }),
    api("/api/activation", "POST", "", {
      action: "accept",
      token: key,
      password,
    }),
  ]);
  assert.equal(accepts.filter((r) => r.status === 200).length, 1);
  assert.equal(accepts.filter((r) => r.status === 409).length, 1);
  checks += 2;
  await expect(
    await api("/api/activation", "POST", "", {
      action: "accept",
      token: key,
      password,
    }),
    409,
  );
  const finance = await login(email, password),
    financeId = (
      await pool.query('SELECT id FROM "user" WHERE email=$1', [email])
    ).rows[0].id;
  ids.push(financeId);
  await expect(await api("/api/team", "GET", finance), 403);
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: financeId,
      role: "sales",
      active: true,
    }),
    403,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: financeId,
      role: "finance",
      active: false,
    }),
    200,
  );
  await expect(await api("/api/admin/data", "GET", finance), 401);
  await expect(
    await api("/api/auth/sign-in/email", "POST", "", { email, password }),
    401,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: financeId,
      role: "finance",
      active: true,
    }),
    200,
  );
  await expect(
    await api("/api/team", "POST", owner.cookie, {
      action: "member",
      id: financeId,
      role: "finance",
      active: true,
    }),
    403,
  );
  const secondEmail = `${randomUUID()}@vertice.test`;
  emails.push(secondEmail);
  const expired = await expect(
    await api("/api/team", "POST", owner.cookie, {
      action: "invite",
      companyId: "00000000-0000-4000-8000-000000000001",
      name: "Vendedor convidado",
      email: secondEmail,
      role: "sales",
    }),
    200,
  );
  await pool.query(
    "UPDATE erp_invitations SET expires_at=now()-interval '1 minute' WHERE id=$1",
    [expired.id],
  );
  await expect(
    await api("/api/activation", "POST", "", {
      action: "inspect",
      token: token(expired.activationUrl),
    }),
    409,
  );
  const renewed = await expect(
    await api("/api/team", "POST", owner.cookie, {
      action: "reissue",
      id: expired.id,
    }),
    200,
  );
  await expect(
    await api("/api/team", "POST", owner.cookie, {
      action: "revoke",
      id: expired.id,
    }),
    403,
  );
  await expect(
    await api("/api/activation", "POST", "", {
      action: "inspect",
      token: token(expired.activationUrl),
    }),
    409,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "revoke",
      id: expired.id,
    }),
    200,
  );
  await expect(
    await api("/api/activation", "POST", "", {
      action: "accept",
      token: token(renewed.activationUrl),
      password,
    }),
    409,
  );
  const customerInput = {
    requestId: randomUUID(),
    name: "Cliente sintético do vendedor",
    personType: "individual",
    phone: "47999999999",
    email: "",
    document: "",
    address: { city: "Joinville", state: "SC" },
    note: "",
  };
  const client = await expect(
    await api("/api/admin/customers", "POST", sales.cookie, customerInput),
    200,
  );
  const ownerData = await expect(
      await api("/api/admin/data", "GET", owner.cookie),
      200,
    ),
    customer = ownerData.customers.find(
      (c: { id: string }) => c.id === client.id,
    );
  const vehicle = await expect(
    await api("/api/admin/vehicles", "POST", owner.cookie, {
      requestId: randomUUID(),
      slug: `teste-equipe-${randomUUID()}`,
      brand: "Fiat",
      model: "Argo teste",
      version: "Drive",
      year: 2023,
      price: 6500000,
      km: 1000,
      transmission: "Manual",
      fuel: "Flex",
      color: "Branco",
      power: "75 cv",
      category: "Hatch",
      features: { comfort: [], safety: [], technology: [] },
      status: "available",
      published: false,
      purchase: {
        amount: 5000000,
        party: "Fornecedor de teste",
        date: today(),
        due: today(),
      },
    }),
    200,
  );
  vehicles.push(vehicle.id);
  await expect(
    await api("/api/admin/operations", "POST", sales.cookie, {
      requestId: randomUUID(),
      kind: "sale",
      customerId: client.id,
      vehicleId: vehicle.id,
      amount: 6500000,
      party: "Nome adulterado no navegador",
      date: today(),
      note: "Teste de vínculo com cliente",
      installments: [{ amount: 6500000, due: today() }],
    }),
    200,
  );
  await expect(
    await api("/api/admin/customers", "POST", owner.cookie, {
      ...customerInput,
      id: client.id,
      revision: customer.revision,
      name: "Cliente com nome atualizado",
      phone: "47988888888",
    }),
    200,
  );
  await expect(
    await api("/api/admin/customers", "POST", owner.cookie, {
      ...customerInput,
      id: client.id,
      revision: customer.revision,
    }),
    409,
  );
  const history = await expect(
      await api("/api/admin/data", "GET", owner.cookie),
      200,
    ),
    sale = history.operations.find(
      (o: { customer_id: string }) => o.customer_id === client.id,
    );
  assert.equal(sale.party, customerInput.name);
  assert.equal(sale.customer_snapshot.phone, "47999999999");
  assert.equal(
    history.customers.find((c: { id: string }) => c.id === client.id).phone,
    "47988888888",
  );
  checks += 3;
  assert.ok(
    history.audits.every(
      (a: { action: string; name: string }) =>
        !a.action.startsWith("team.") &&
        !a.action.startsWith("security.") &&
        a.name !== "Teste support",
    ),
  );
  checks++;
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: owner.id,
      role: "owner",
      active: false,
    }),
    200,
  );
  await expect(await api("/api/admin/data", "GET", owner.cookie), 401);
  await expect(
    await api("/api/auth/sign-in/email", "POST", "", {
      email: owner.email,
      password: owner.password,
    }),
    401,
  );
  await expect(
    await api("/api/team", "POST", support.cookie, {
      action: "member",
      id: owner.id,
      role: "owner",
      active: true,
    }),
    200,
  );
  assert.ok(validDocument("529.982.247-25", "individual"));
  assert.ok(!validDocument("11111111111", "individual"));
  assert.ok(validDocument("12.ABC.345/01DE-35", "company"));
  assert.ok(!validDocument("12.ABC.345/01DE-36", "company"));
  checks += 4;
  console.log(
    `Equipe e clientes: ${checks} verificações passaram, incluindo restrição financeira, aprovação pelo dono, convite de uso único, revogação de sessão e histórico imutável da venda.`,
  );
} finally {
  const invited = (
    await pool.query('SELECT id FROM "user" WHERE email=ANY($1::text[])', [
      emails,
    ])
  ).rows.map((r) => r.id);
  const all = [...new Set([...ids, ...invited])];
  await pool.query("DELETE FROM erp_payments WHERE actor=ANY($1::text[])", [
    all,
  ]);
  await pool.query(
    "DELETE FROM erp_entries WHERE operation_id IN (SELECT id FROM erp_operations WHERE actor=ANY($1::text[]))",
    [all],
  );
  await pool.query("DELETE FROM erp_operations WHERE actor=ANY($1::text[])", [
    all,
  ]);
  await pool.query("DELETE FROM erp_vehicles WHERE id=ANY($1::uuid[])", [
    vehicles,
  ]);
  await pool.query(
    "DELETE FROM erp_customers WHERE created_by=ANY($1::text[])",
    [all],
  );
  await pool.query("DELETE FROM erp_audit WHERE actor=ANY($1::text[])", [all]);
  await pool.query(
    "DELETE FROM erp_invitations WHERE requested_by=ANY($1::text[]) OR email=ANY($2::text[])",
    [all, emails],
  );
  await pool.query('DELETE FROM "user" WHERE id=ANY($1::text[])', [all]);
  await pool.end();
}

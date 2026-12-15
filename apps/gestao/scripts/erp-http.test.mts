import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";
import { today } from "../src/features/admin/domain";
const base = process.env.BETTER_AUTH_URL;
if (!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw new Error("Use somente o servidor local de teste.");
if (
  !process.env.DATABASE_URL ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error("Use somente PostgreSQL local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const createdUsers: string[] = [],
  createdVehicles: string[] = [];
const photoKeys: string[] = [];
let checks = 0;
async function api(
  path: string,
  method = "GET",
  cookie = "",
  body?: unknown,
  origin = base!,
) {
  const headers: Record<string, string> = {};
  if (cookie) headers.Cookie = cookie;
  if (method !== "GET") {
    headers.Origin = origin;
    headers["Content-Type"] = "application/json";
  }
  return fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
}
async function user(role: string) {
  const id = randomUUID(),
    email = `${id}@vertice.test`,
    password = randomUUID() + randomUUID();
  createdUsers.push(id);
  await pool.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","createdAt","updatedAt") VALUES($1,$2,$3,true,now(),now())',
    [id, `Teste HTTP ${role}`, email],
  );
  await pool.query(
    'INSERT INTO account(id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES($1,$2,\'credential\',$2,$3,now(),now())',
    [randomUUID(), id, await hashPassword(password)],
  );
  await pool.query(
    "INSERT INTO erp_members(user_id,role,company_id) VALUES($1,$2,CASE WHEN $2='support' THEN NULL ELSE '00000000-0000-4000-8000-000000000001'::uuid END)",
    [id, role],
  );
  const response = await api("/api/auth/sign-in/email", "POST", "", {
    email,
    password,
  });
  assert.equal(response.status, 200);
  checks++;
  const cookie = response.headers
    .getSetCookie()
    .map((s) => s.split(";")[0])
    .join("; ");
  if (role === "owner") {
    const sessions = [cookie];
    for (let i = 0; i < 3; i++) {
      const login = await api("/api/auth/sign-in/email", "POST", "", {
        email,
        password,
      });
      assert.equal(login.status, 200);
      checks++;
      sessions.push(
        login.headers
          .getSetCookie()
          .map((s) => s.split(";")[0])
          .join("; "),
      );
    }
    const results = await Promise.all(
      sessions.map((session) => api("/api/admin/data", "GET", session)),
    );
    assert.ok(results.every((result) => result.status === 200));
    checks++;
  }
  return cookie;
}
try {
  assert.equal((await api("/api/admin/data")).status, 401);
  checks++;
  assert.equal(
    (
      await api(
        "/api/admin/settings",
        "POST",
        "",
        { stockMin: 3 },
        "https://example.invalid",
      )
    ).status,
    403,
  );
  checks++;
  assert.equal(
    (
      await api("/api/auth/sign-up/email", "POST", "", {
        name: "Proibido",
        email: "no-signup@vertice.test",
        password: randomUUID(),
      })
    ).status,
    400,
  );
  checks++;
  const owner = await user("owner"),
    sales = await user("sales"),
    finance = await user("finance");
  const slug = `teste-http-${randomUUID()}`,
    date = today();
  const input = {
    requestId: randomUUID(),
    slug,
    internal: {
      plate: "",
      vin: "TEST-VIN-PRIVATE",
      note: "Observação restrita de teste",
    },
    brand: "Fiat",
    model: "Argo HTTP teste",
    version: "Drive 1.0",
    year: 2023,
    price: 6000000,
    km: 1000,
    transmission: "Manual",
    fuel: "Flex",
    color: "Branco",
    power: "75 cv",
    category: "Hatch",
    badge: "",
    features: { comfort: [], safety: [], technology: [] },
    status: "available",
    published: false,
    purchase: {
      amount: 5000000,
      party: "Fornecedor privado HTTP",
      date,
      due: date,
    },
  };
  const created = await api("/api/admin/vehicles", "POST", owner, input);
  assert.equal(created.status, 200, await created.clone().text());
  const id = (await created.json()).id;
  createdVehicles.push(id);
  checks++;
  assert.equal(
    (await api("/api/admin/vehicles", "POST", finance, input)).status,
    403,
  );
  checks++;
  assert.equal(
    (await api("/api/admin/payments", "POST", sales, {})).status,
    403,
  );
  checks++;
  assert.equal(
    (await api("/api/admin/operations", "POST", sales, { kind: "expense" }))
      .status,
    403,
  );
  checks++;
  const salesData = await (await api("/api/admin/data", "GET", sales)).json();
  assert.equal(salesData.entries.length, 0);
  assert.equal(salesData.payments.length, 0);
  assert.ok(
    salesData.operations.every((o: { kind: string }) => o.kind === "sale"),
  );
  checks += 3;
  const form = new FormData();
  form.set("vehicleId", id);
  form.set(
    "photo",
    new File(
      [await readFile(new URL("./fixtures/car.webp", import.meta.url))],
      "argo.webp",
      { type: "image/webp" },
    ),
  );
  const upload = await fetch(base + "/api/admin/photos", {
    method: "POST",
    headers: { Origin: base!, Cookie: owner },
    body: form,
  });
  assert.equal(upload.status, 200, await upload.clone().text());
  const photo = (await upload.json()).id;
  photoKeys.push(`${photo}.webp`);
  checks++;
  assert.equal((await api(`/api/media/${photo}`)).status, 404);
  checks++;
  const vehicle = (
    await (await api("/api/admin/data", "GET", owner)).json()
  ).vehicles.find((v: { id: string }) => v.id === id);
  const published = await api("/api/admin/vehicles", "POST", owner, {
    ...input,
    id,
    revision: vehicle.revision,
    purchase: undefined,
    published: true,
  });
  assert.equal(published.status, 200, await published.clone().text());
  checks++;
  assert.equal((await api(`/api/media/${photo}`)).status, 200);
  checks++;
  const html = await (await fetch(process.env.SITE_PUBLIC_URL! + "/")).text();
  assert.ok(html.includes(slug));
  assert.ok(!html.includes("TEST-VIN-PRIVATE"));
  assert.ok(!html.includes("Fornecedor privado HTTP"));
  checks += 3;
  const customerResponse = await api("/api/admin/customers", "POST", sales, {
    requestId: randomUUID(),
    name: "Cliente HTTP teste",
    personType: "individual",
    phone: "47999999999",
    email: "",
    document: "",
    address: {},
    note: "",
    archived: false,
  });
  assert.equal(
    customerResponse.status,
    200,
    await customerResponse.clone().text(),
  );
  const customerId = (await customerResponse.json()).id;
  checks++;
  const sale = await api("/api/admin/operations", "POST", sales, {
    requestId: randomUUID(),
    kind: "sale",
    customerId,
    vehicleId: id,
    amount: 6000000,
    party: "Cliente HTTP teste",
    date,
    note: "Negociação sintética local",
    category: "",
    installments: [{ amount: 6000000, due: date }],
  });
  assert.equal(sale.status, 200, await sale.clone().text());
  checks++;
  const after = await (await api("/api/admin/data", "GET", sales)).json();
  assert.ok(
    after.operations.some((o: { vehicle_id: string }) => o.vehicle_id === id),
  );
  checks++;
  assert.equal((await api(`/api/media/${photo}`)).status, 404);
  checks++;
  assert.ok(!(await (await fetch(process.env.SITE_PUBLIC_URL! + "/")).text()).includes(slug));
  checks++;
  const signout = await api("/api/auth/sign-out", "POST", sales, {});
  assert.equal(signout.status, 200);
  assert.equal((await api("/api/admin/data", "GET", sales)).status, 401);
  checks += 2;
  console.log(
    `ERP HTTP: ${checks} verificações passaram: login, permissões, origem, upload, publicação, dados privados, venda e encerramento de sessão.`,
  );
} finally {
  await pool.query("DELETE FROM erp_payments WHERE actor=ANY($1::text[])", [
    createdUsers,
  ]);
  await pool.query(
    "DELETE FROM erp_entries WHERE operation_id IN (SELECT id FROM erp_operations WHERE actor=ANY($1::text[]))",
    [createdUsers],
  );
  await pool.query("DELETE FROM erp_operations WHERE actor=ANY($1::text[])", [
    createdUsers,
  ]);
  await pool.query("DELETE FROM erp_photos WHERE vehicle_id=ANY($1::uuid[])", [
    createdVehicles,
  ]);
  await pool.query("DELETE FROM erp_vehicles WHERE id=ANY($1::uuid[])", [
    createdVehicles,
  ]);
  await pool.query("DELETE FROM erp_audit WHERE actor=ANY($1::text[])", [
    createdUsers,
  ]);
  await pool.query(
    "DELETE FROM erp_customers WHERE created_by=ANY($1::text[])",
    [createdUsers],
  );
  await pool.query('DELETE FROM "user" WHERE id=ANY($1::text[])', [
    createdUsers,
  ]);
  for (const key of photoKeys)
    if (/^[a-f0-9-]+\.webp$/.test(key))
      await unlink(join(".data", "photos", key)).catch(() => {});
  await pool.end();
}

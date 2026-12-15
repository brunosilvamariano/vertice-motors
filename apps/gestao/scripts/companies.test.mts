import { request as httpRequest } from "node:http";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";
import { actorTransaction } from "../src/features/companies/scope";
import { today } from "../src/features/admin/domain";
const base = process.env.BETTER_AUTH_URL!;
if (
  !base ||
  !process.env.DATABASE_URL ||
  ![base, process.env.DATABASE_URL].every((url) =>
    ["localhost", "127.0.0.1"].includes(new URL(url).hostname),
  )
)
  throw new Error("Somente ambiente local.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
const users: string[] = [],
  companies: string[] = [],
  photoKeys: string[] = [];
let checks = 0;
const ip = `127.253.${parseInt(randomUUID().slice(0, 2), 16)}.${parseInt(randomUUID().slice(0, 2), 16)}`;
async function renderSite(
  hostname: string,
): Promise<{ status: number; html: string }> {
  return new Promise((resolve, reject) => {
    const request = httpRequest(
      process.env.SITE_PUBLIC_URL!,
      { headers: { host: hostname } },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () =>
          resolve({
            status: response.statusCode || 0,
            html: Buffer.concat(chunks).toString(),
          }),
        );
      },
    );
    request.on("error", reject);
    request.end();
  });
}
async function api(
  path: string,
  cookie = "",
  body?: unknown,
  headers: Record<string, string> = {},
) {
  return fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    redirect: "manual",
    headers: {
      Cookie: cookie,
      Origin: base,
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function ok(response: Response, status = 200) {
  assert.equal(
    response.status,
    status,
    `${response.url}: ${await response.clone().text()}`,
  );
  checks++;
  return response.json();
}
async function user(role: string, companyId: string | null = null) {
  const id = randomUUID(),
    email = `${id}@vertice.test`,
    password = randomUUID();
  users.push(id);
  await pool.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","updatedAt") VALUES($1,$2,$3,false,now())',
    [id, `Teste isolado ${role}`, email],
  );
  await pool.query(
    'INSERT INTO account(id,"accountId","providerId","userId",password,"updatedAt") VALUES($1,$2,\'credential\',$2,$3,now())',
    [randomUUID(), id, await hashPassword(password)],
  );
  await pool.query(
    "INSERT INTO erp_members(user_id,role,company_id) VALUES($1,$2,$3)",
    [id, role, companyId],
  );
  const response = await api("/api/auth/sign-in/email", "", {
    email,
    password,
  });
  await ok(response);
  return {
    id,
    cookie: response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; "),
  };
}
try {
  const support = await user("support");
  const stamp = randomUUID().slice(0, 8);
  async function company(label: string) {
    const slug = `qa-${label}-${stamp}`;
    const result = await ok(
      await api("/api/companies", support.cookie, {
        name: `Revenda ${label} ${stamp}`,
        slug,
        domains: [`${slug}.test`],
        publicData: {
          whatsapp: "5547999999999",
          address: `Endereço fictício ${label}`,
        },
      }),
    );
    companies.push(result.id);
    return { id: result.id, slug };
  }
  const a = await company("alfa"),
    b = await company("beta"),
    ownerA = await user("owner", a.id),
    ownerB = await user("owner", b.id);
  await ok(await api("/api/companies", ownerA.cookie), 403);
  await ok(
    await api("/api/companies", ownerA.cookie, {
      name: "Tentativa indevida",
      slug: "nao-permitida",
      publicData: { whatsapp: "5547999999999" },
    }),
    403,
  );
  async function vehicle(cookie: string) {
    return (
      await ok(
        await api("/api/admin/vehicles", cookie, {
          requestId: randomUUID(),
          slug: "mesmo-anuncio",
          brand: "Fiat",
          model: "Argo",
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
          internal: { plate: "ABC1D23", vin: "", note: "Dado privado" },
          purchase: {
            amount: 5000000,
            party: "Fornecedor privado",
            date: today(),
            due: today(),
          },
        }),
      )
    ).id;
  }
  const va = await vehicle(ownerA.cookie),
    vb = await vehicle(ownerB.cookie);
  const da = await ok(
      await api("/api/admin/data", ownerA.cookie, undefined, {
        "x-tenant-id": b.id,
      }),
    ),
    db = await ok(
      await api("/api/admin/data?companyId=" + a.id, ownerB.cookie),
    );
  assert.deepEqual(
    da.vehicles.map((v: { id: string }) => v.id),
    [va],
  );
  assert.deepEqual(
    db.vehicles.map((v: { id: string }) => v.id),
    [vb],
  );
  checks += 2;
  const unscoped = await actorTransaction(
    pool,
    ownerA.id,
    async (connection) =>
      (await connection.query("SELECT id FROM erp_vehicles")).rows,
  );
  assert.deepEqual(
    unscoped.map((v) => v.id),
    [va],
  );
  checks++;
  await assert.rejects(
    () =>
      actorTransaction(pool, ownerA.id, async (connection) =>
        connection.query(
          "INSERT INTO erp_photos(id,vehicle_id,storage_key,storage_url) VALUES($1,$2,'teste','local')",
          [randomUUID(), vb],
        ),
      ),
    /foreign key/i,
  );
  checks++;
  await assert.rejects(
    () =>
      actorTransaction(pool, ownerA.id, async (connection) =>
        connection.query("UPDATE erp_vehicles SET company_id=$2 WHERE id=$1", [
          va,
          b.id,
        ]),
      ),
    /row-level security/i,
  );
  checks++;
  const noContext = await pool.connect();
  try {
    await noContext.query("BEGIN");
    await noContext.query("SET LOCAL ROLE clarideias_tenant");
    assert.equal(
      (await noContext.query("SELECT count(*)::int count FROM erp_vehicles"))
        .rows[0].count,
      0,
    );
    checks++;
    await noContext.query("COMMIT");
  } finally {
    noContext.release();
  }
  await ok(
    await api("/api/admin/payments", ownerA.cookie, {
      requestId: randomUUID(),
      entryId: db.entries[0].id,
      amount: 100,
      date: today(),
      method: "Pix",
      note: "Teste sintético",
    }),
    409,
  );
  const foreign = db.vehicles[0];
  await ok(
    await api("/api/admin/vehicles", ownerA.cookie, {
      ...foreign.data,
      id: vb,
      requestId: randomUUID(),
      slug: foreign.slug,
      price: 6500000,
      status: "available",
      published: false,
      revision: foreign.revision,
      internal: foreign.internal,
    }),
    409,
  );
  async function customer(cookie: string, label: string) {
    return (
      await ok(
        await api("/api/admin/customers", cookie, {
          requestId: randomUUID(),
          name: `Cliente fictício ${label}`,
          personType: "individual",
          document: "52998224725",
          phone: "47999999999",
          address: { city: "Joinville", state: "SC" },
          email: "",
          note: "Teste sintético",
        }),
      )
    ).id;
  }
  const ca = await customer(ownerA.cookie, "alfa"),
    cb = await customer(ownerB.cookie, "beta");
  const crossCustomer = await api("/api/admin/customers", ownerA.cookie, {
    id: cb,
    requestId: randomUUID(),
    revision: 1,
    name: "Tentativa cruzada",
    personType: "individual",
    document: "",
    phone: "47999999999",
    address: { city: "", state: "" },
    email: "",
    note: "Teste sintético",
  });
  await ok(crossCustomer, 409);
  const invite = await ok(
    await api("/api/team", ownerB.cookie, {
      action: "invite",
      name: "Funcionário fictício beta",
      email: `${randomUUID()}@vertice.test`,
      role: "sales",
    }),
  );
  await ok(
    await api("/api/team", ownerA.cookie, { action: "reissue", id: invite.id }),
    403,
  );
  const teamA = await ok(await api("/api/team", ownerA.cookie));
  assert.ok(!JSON.stringify(teamA).includes(invite.id));
  checks++;
  async function photo(cookie: string, vehicleId: string, companyId: string) {
    const form = new FormData();
    form.set("vehicleId", vehicleId);
    form.set(
      "photo",
      new Blob(
        [
          new Uint8Array(
            await readFile(new URL("./fixtures/car.webp", import.meta.url)),
          ),
        ],
        { type: "image/webp" },
      ),
      "foto.webp",
    );
    const response = await fetch(base + "/api/admin/photos", {
      method: "POST",
      headers: { Cookie: cookie, Origin: base },
      body: form,
    });
    const result = await ok(response);
    const key = (
      await pool.query("SELECT storage_key FROM erp_photos WHERE id=$1", [
        result.id,
      ])
    ).rows[0].storage_key;
    assert.ok(key.startsWith(`companies/${companyId}/`));
    checks++;
    photoKeys.push(key);
    return result.id;
  }
  const pa = await photo(ownerA.cookie, va, a.id);
  await photo(ownerB.cookie, vb, b.id);
  assert.equal((await api(`/api/media/${pa}`, ownerB.cookie)).status, 404);
  checks++;
  assert.equal(
    (await api(`/api/public/dealerships/${a.slug}/media/${pa}`)).status,
    404,
  );
  checks++;
  for (const [owner, data, id] of [
    [ownerA, da, va],
    [ownerB, db, vb],
  ] as const) {
    const row = data.vehicles[0];
    await ok(
      await api("/api/admin/vehicles", owner.cookie, {
        ...row.data,
        id,
        requestId: randomUUID(),
        slug: row.slug,
        price: 6500000,
        status: "available",
        published: true,
        revision: 2,
        internal: row.internal,
      }),
    );
  }
  const publicA = await ok(
      await api(`/api/public/dealerships/${a.slug}/vehicles`),
    ),
    publicB = await ok(await api(`/api/public/dealerships/${b.slug}/vehicles`));
  assert.equal(publicA.vehicles.length, 1);
  assert.equal(publicB.vehicles.length, 1);
  assert.equal(publicA.company.id, a.id);
  assert.equal(publicB.company.id, b.id);
  assert.ok(!JSON.stringify(publicA).includes("Fornecedor privado"));
  assert.ok(!JSON.stringify(publicA).includes("Dado privado"));
  checks += 6;
  const integratedA = await ok(
    await api(`/api/public/site?hostname=${a.slug}.test`, ownerB.cookie),
  );
  const integratedB = await ok(await api(`/api/public/site?slug=${b.slug}`));
  assert.equal(integratedA.company.id, a.id);
  assert.equal(integratedB.company.id, b.id);
  assert.equal(integratedA.vehicles.length, 1);
  assert.ok(integratedA.vehicles[0].image.startsWith(base + "/api/public/"));
  assert.ok(!JSON.stringify(integratedA).includes("Fornecedor privado"));
  assert.ok(!JSON.stringify(integratedA).includes("Dado privado"));
  assert.equal(
    (await api("/api/public/site?hostname=unknown.invalid")).status,
    404,
  );
  assert.equal(
    (await api(`/api/public/site?hostname=${a.slug}.test&slug=${b.slug}`))
      .status,
    400,
  );
  checks += 8;
  assert.equal(
    (await api(`/api/public/dealerships/${b.slug}/media/${pa}`)).status,
    404,
  );
  assert.equal(
    (await api(`/api/public/dealerships/${a.slug}/media/${pa}`)).status,
    200,
  );
  checks += 2;
  const pageA = await renderSite(`${a.slug}.test`);
  const htmlA = pageA.html;
  assert.ok(
    htmlA.includes(`Revenda alfa ${stamp}`),
    `Página da revenda respondeu ${pageA.status}: ${htmlA.match(/<title>(.*?)<\/title>/)?.[1]}`,
  );
  assert.ok(!htmlA.includes(`Revenda beta ${stamp}`));
  checks += 2;
  await ok(
    await api("/api/admin/operations", ownerA.cookie, {
      requestId: randomUUID(),
      kind: "sale",
      vehicleId: va,
      customerId: cb,
      amount: 6500000,
      party: "Cliente fictício",
      date: today(),
      note: "Teste sintético",
      installments: [{ amount: 6500000, due: today() }],
    }),
    409,
  );
  await ok(
    await api("/api/admin/operations", ownerA.cookie, {
      requestId: randomUUID(),
      kind: "sale",
      vehicleId: va,
      customerId: ca,
      amount: 6500000,
      party: "Cliente fictício",
      date: today(),
      note: "Teste sintético",
      installments: [{ amount: 6500000, due: today() }],
    }),
  );
  assert.equal(
    (await ok(await api(`/api/public/dealerships/${a.slug}/vehicles`))).vehicles
      .length,
    0,
  );
  assert.equal(
    (await ok(await api(`/api/public/dealerships/${b.slug}/vehicles`))).vehicles
      .length,
    1,
  );
  checks += 2;
  const limited = await ok(await api("/api/admin/data", support.cookie));
  assert.equal(limited.customers.length, 0);
  assert.equal(limited.operations.length, 0);
  assert.equal(limited.vehicles.length, 0);
  checks += 3;
  await pool.query("UPDATE erp_companies SET active=false WHERE id=$1", [a.id]);
  await ok(await api("/api/admin/data", ownerA.cookie), 401);
  assert.equal(
    (await api(`/api/public/dealerships/${a.slug}/vehicles`)).status,
    404,
  );
  checks++;
  await ok(await api("/api/admin/data", ownerB.cookie));
  console.log(
    `Multiempresa: ${checks} verificações passaram: duas revendas, RLS real, referências cruzadas, placas/CPF repetidos, convites, fotos privadas, domínio, catálogo, venda e suspensão.`,
  );
} finally {
  await pool.query(
    "DELETE FROM erp_payments WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query("DELETE FROM erp_entries WHERE company_id=ANY($1::uuid[])", [
    companies,
  ]);
  await pool.query(
    "DELETE FROM erp_operations WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query("DELETE FROM erp_photos WHERE company_id=ANY($1::uuid[])", [
    companies,
  ]);
  await pool.query(
    "DELETE FROM erp_vehicles WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query(
    "DELETE FROM erp_customers WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query(
    "DELETE FROM erp_invitations WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query(
    "DELETE FROM erp_audit WHERE company_id=ANY($1::uuid[]) OR actor=ANY($2::text[])",
    [companies, users],
  );
  await pool.query('DELETE FROM "user" WHERE id=ANY($1::text[])', [users]);
  await pool.query(
    "DELETE FROM erp_settings WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query(
    "DELETE FROM erp_company_domains WHERE company_id=ANY($1::uuid[])",
    [companies],
  );
  await pool.query("DELETE FROM erp_companies WHERE id=ANY($1::uuid[])", [
    companies,
  ]);
  for (const key of photoKeys)
    if (
      /^companies\/[a-f0-9-]+\/vehicles\/[a-f0-9-]+\.webp$/.test(key) &&
      companies.some((id) => key.startsWith(`companies/${id}/`))
    )
      await unlink(join(".data/photos", key)).catch(() => {});
  await pool.end();
}

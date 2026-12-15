import { prismaCli } from "./lib/prisma-cli";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { Pool } from "pg";
import {
  saveVehicle,
  recordOperation,
  recordPayment,
  voidPayment,
} from "../src/features/admin/service";
import { cents, today, type VehicleInput } from "../src/features/admin/domain";
import { csv, report } from "../src/features/admin/reports";
import type { AdminData } from "../src/features/admin/types";
if (!process.env.DATABASE_URL)
  throw new Error("Configure o banco local para os testes.");
const location = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost"].includes(location.hostname))
  throw new Error("Este teste só permite PostgreSQL local.");
const schema = `erp_test_${randomUUID().replaceAll("-", "")}`;
const root = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
await root.query(`CREATE DATABASE "${schema}"`);
const testUrl = new URL(process.env.DATABASE_URL!);
testUrl.pathname = `/${schema}`;
const pool = new Pool({
  connectionString: testUrl.toString(),
  max: 5,
});
const customerId = randomUUID();
const actor = "test-owner",
  date = today();
const input: VehicleInput = {
  requestId: randomUUID(),
  internal: { plate: "", vin: "", note: "" },
  slug: "veiculo-de-teste",
  brand: "Fiat",
  model: "Argo",
  version: "Drive 1.0",
  year: 2023,
  price: 6000000,
  km: 12000,
  transmission: "Manual",
  fuel: "Flex",
  color: "Branco",
  power: "75 cv",
  category: "Hatch",
  badge: "",
  features: { comfort: [], safety: [], technology: [] },
  status: "available",
  published: false,
  purchase: { amount: 5000000, party: "Fornecedor teste", date, due: date },
};
let checks = 0;
async function rejected(fn: () => Promise<unknown>, pattern: RegExp) {
  await assert.rejects(fn, pattern);
  checks++;
}
try {
  execFileSync(
    process.execPath,
    [prismaCli, "migrate", "deploy"],
    {
      env: {
        ...process.env,
        DATABASE_URL: testUrl.toString(),
        DIRECT_DATABASE_URL: testUrl.toString(),
      },
      stdio: "pipe",
    },
  );
  await pool.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","updatedAt") VALUES($1,\'Teste transacional\',\'transaction@vertice.test\',false,now())',
    [actor],
  );
  await pool.query(
    "INSERT INTO erp_members(user_id,role,company_id) VALUES($1,'owner','00000000-0000-4000-8000-000000000001')",
    [actor],
  );
  await pool.query(
    "INSERT INTO erp_customers(id,name,person_type,phone,created_by,company_id) VALUES($1,'Cliente teste','individual','47999999999',$2,'00000000-0000-4000-8000-000000000001')",
    [customerId, actor],
  );
  assert.equal(cents("72900.90"), 7290090);
  assert.throws(() => cents("1.234"));
  checks += 2;
  const id = await saveVehicle(pool, actor, input);
  checks++;
  assert.equal(
    (await pool.query("SELECT amount::text FROM erp_entries")).rows[0].amount,
    "5000000",
  );
  checks++;
  await rejected(
    () =>
      saveVehicle(pool, actor, {
        ...input,
        id,
        revision: 1,
        published: true,
        purchase: undefined,
      }),
    /foto/,
  );
  await saveVehicle(pool, actor, {
    ...input,
    id,
    revision: 1,
    price: 6500000,
    purchase: undefined,
  });
  await rejected(
    () =>
      saveVehicle(pool, actor, {
        ...input,
        id,
        revision: 1,
        purchase: undefined,
      }),
    /outra pessoa/,
  );
  await rejected(
    () =>
      recordOperation(pool, actor, {
        requestId: randomUUID(),
        kind: "sale",
        customerId,
        vehicleId: id,
        amount: 6500000,
        party: "Cliente",
        date,
        note: "Venda teste",
        category: "",
        installments: [{ amount: 1, due: date }],
      }),
    /soma/,
  );
  assert.equal(
    (await pool.query("SELECT status FROM erp_vehicles WHERE id=$1", [id]))
      .rows[0].status,
    "available",
  );
  checks++;
  const saleInput = {
    kind: "sale" as const,
    customerId,
    vehicleId: id,
    amount: 6500000,
    party: "Cliente teste",
    date,
    note: "Venda de teste",
    category: "",
    installments: [{ amount: 6500000, due: date }],
  };
  const sales = await Promise.allSettled([
    recordOperation(pool, actor, { ...saleInput, requestId: randomUUID() }),
    recordOperation(pool, actor, { ...saleInput, requestId: randomUUID() }),
  ]);
  assert.equal(sales.filter((s) => s.status === "fulfilled").length, 1);
  checks++;
  const sale = (
    await pool.query("SELECT id FROM erp_operations WHERE kind='sale'")
  ).rows[0].id;
  const entry = (
    await pool.query("SELECT id FROM erp_entries WHERE operation_id=$1", [sale])
  ).rows[0].id;
  const payments = await Promise.allSettled([
    recordPayment(pool, actor, {
      requestId: randomUUID(),
      entryId: entry,
      amount: 4000000,
      date,
      method: "Pix",
      note: "",
    }),
    recordPayment(pool, actor, {
      requestId: randomUUID(),
      entryId: entry,
      amount: 4000000,
      date,
      method: "Pix",
      note: "",
    }),
  ]);
  assert.equal(payments.filter((p) => p.status === "fulfilled").length, 1);
  checks++;
  const payment = (await pool.query("SELECT id FROM erp_payments")).rows[0].id;
  await voidPayment(pool, actor, payment, "Valor digitado incorretamente");
  checks++;
  await recordPayment(pool, actor, {
    requestId: randomUUID(),
    entryId: entry,
    amount: 2000000,
    date,
    method: "Pix",
    note: "Valor correto",
  });
  const returned = await recordOperation(pool, actor, {
    requestId: randomUUID(),
    kind: "sale_return",
    parentId: sale,
    party: "Cliente teste",
    date,
    note: "Devolução integral de teste",
    category: "",
  });
  assert.equal(
    (
      await pool.query(
        "SELECT amount::text FROM erp_entries WHERE operation_id=$1",
        [returned],
      )
    ).rows[0].amount,
    "2000000",
  );
  checks++;
  assert.equal(
    (await pool.query("SELECT status FROM erp_vehicles WHERE id=$1", [id]))
      .rows[0].status,
    "preparation",
  );
  checks++;
  await rejected(
    () =>
      recordPayment(pool, actor, {
        requestId: randomUUID(),
        entryId: entry,
        amount: 1,
        date,
        method: "Pix",
        note: "",
      }),
    /cancelada/,
  );
  await rejected(
    () =>
      recordOperation(pool, actor, {
        requestId: randomUUID(),
        kind: "sale_return",
        parentId: sale,
        party: "Cliente",
        date,
        note: "Duplicada",
        category: "",
      }),
    /já foi devolvida/,
  );
  await rejected(
    () =>
      voidPayment(
        pool,
        actor,
        (
          payments.find(
            (p) => p.status === "fulfilled",
          ) as PromiseFulfilledResult<string>
        ).value,
        "Anular após devolução",
      ),
    /devolução vinculada/,
  );
  const expense = {
    requestId: randomUUID(),
    kind: "expense" as const,
    amount: 100000,
    party: "Oficina",
    vehicleId: id,
    date,
    note: "Manutenção do carro",
    category: "Manutenção",
    installments: [{ amount: 100000, due: date }],
  };
  await recordOperation(pool, actor, expense);
  await rejected(() => recordOperation(pool, actor, expense), /duplicate key/);
  const data = {
    vehicles: (await pool.query("SELECT * FROM erp_vehicles")).rows,
    operations: (
      await pool.query("SELECT *,occurred_on::text date FROM erp_operations")
    ).rows,
    entries: (await pool.query("SELECT *,due_on::text due FROM erp_entries"))
      .rows,
    payments: (
      await pool.query("SELECT *,paid_on::text date FROM erp_payments")
    ).rows,
  } as AdminData;
  const summary = report(data, date, date);
  assert.equal(summary.stockCost, 5100000);
  assert.equal(summary.activeSales.length, 0);
  assert.equal(summary.cash.in, 2000000);
  checks += 3;
  const purchase = (
    await pool.query("SELECT id FROM erp_operations WHERE kind='purchase'")
  ).rows[0].id;
  await recordOperation(pool, actor, {
    requestId: randomUUID(),
    kind: "purchase_return",
    parentId: purchase,
    party: "Fornecedor",
    date,
    note: "Devolução ao fornecedor",
    category: "",
  });
  assert.equal(
    (await pool.query("SELECT status FROM erp_vehicles WHERE id=$1", [id]))
      .rows[0].status,
    "returned",
  );
  checks++;
  assert.match(csv([['=HYPERLINK("x")', "Nome;valor"]]), /"'=HYPERLINK/);
  checks++;
  console.log(
    `ERP: ${checks} verificações passaram, incluindo venda simultânea, pagamentos concorrentes, devolução, custo, caixa e CSV.`,
  );
} finally {
  await pool.end();
  // Nome gerado internamente, nunca recebido de argumento ou variável externa.
  await root.query(`DROP DATABASE "${schema}"`);
  await root.end();
}

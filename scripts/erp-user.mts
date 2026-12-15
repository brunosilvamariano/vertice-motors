import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { hashPassword } from "better-auth/crypto";
// Provisionamento somente no terminal administrativo. Nunca há cadastro público.
const email = process.env.ERP_USER_EMAIL?.trim().toLowerCase();
const name = process.env.ERP_USER_NAME?.trim();
const password = process.env.ERP_USER_PASSWORD;
const role = process.env.ERP_USER_ROLE || "owner";
const companyId = role === "support" ? null : process.env.ERP_COMPANY_ID;
if (
  !email ||
  !name ||
  !password ||
  password.length < 12 ||
  !["owner", "sales", "finance", "support"].includes(role) ||
  (role !== "support" && !companyId)
)
  throw new Error(
    "Configure ERP_USER_EMAIL, ERP_USER_NAME, ERP_USER_PASSWORD (mínimo 12 caracteres) e ERP_USER_ROLE (owner/support/sales/finance).",
  );
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const db = await pool.connect();
try {
  const hash = await hashPassword(password);
  await db.query("BEGIN");
  const found = (
    await db.query('SELECT id FROM "user" WHERE email=$1', [email])
  ).rows[0];
  const id = found?.id || randomUUID();
  if (found) {
    await db.query('UPDATE "user" SET name=$2,"updatedAt"=now() WHERE id=$1', [
      id,
      name,
    ]);
    const credential = await db.query(
      'UPDATE account SET password=$2,"updatedAt"=now() WHERE "userId"=$1 AND "providerId"=\'credential\'',
      [id, hash],
    );
    if (!credential.rowCount)
      await db.query(
        'INSERT INTO account(id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES($1,$2,\'credential\',$2,$3,now(),now())',
        [randomUUID(), id, hash],
      );
    await db.query('DELETE FROM session WHERE "userId"=$1', [id]);
  } else {
    await db.query(
      'INSERT INTO "user"(id,name,email,"emailVerified","createdAt","updatedAt") VALUES($1,$2,$3,true,now(),now())',
      [id, name, email],
    );
    await db.query(
      'INSERT INTO account(id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES($1,$2,\'credential\',$2,$3,now(),now())',
      [randomUUID(), id, hash],
    );
  }
  await db.query(
    "INSERT INTO erp_members(user_id,role,company_id) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET role=$2,company_id=$3,active=true",
    [id, role, companyId],
  );
  await db.query(
    "INSERT INTO erp_audit(id,actor,action,entity_id) VALUES($1,$2,'member.provisioned',$2)",
    [randomUUID(), id],
  );
  await db.query("COMMIT");
  console.log(
    "Usuário provisionado. Sessões anteriores encerradas. Nenhuma senha foi exibida.",
  );
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  db.release();
  await pool.end();
}

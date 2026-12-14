import { readFileSync } from "node:fs";
import { Pool } from "pg";
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../src/server/auth-options";
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
try {
  const migration = await getMigrations(authOptions(pool));
  await migration.runMigrations();
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(readFileSync("database/001-erp.sql", "utf8"));
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
  console.log(
    "Estrutura de autenticação e gestão preparada. Nenhum anúncio de demonstração foi importado.",
  );
} finally {
  await pool.end();
}

import "server-only";
import { Pool } from "pg";
const globalDb = globalThis as unknown as { erpPool?: Pool };
export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
export function getPool() {
  if (!process.env.DATABASE_URL)
    throw new Error("Banco de dados não configurado.");
  return (globalDb.erpPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 20000,
  }));
}

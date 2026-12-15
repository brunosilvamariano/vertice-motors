import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getPool } from "./db";
// Cache separado após a migração: o hot reload não deve reutilizar o cliente sem empresas.
const globalPrisma = globalThis as unknown as { clarideiasPrisma?: PrismaClient };
export function getPrisma() {
  return (globalPrisma.clarideiasPrisma ??= new PrismaClient({
    adapter: new PrismaPg(getPool()),
  }));
}

import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getPool } from "./db";
const globalPrisma = globalThis as unknown as { erpPrisma?: PrismaClient };
export function getPrisma() {
  return (globalPrisma.erpPrisma ??= new PrismaClient({
    adapter: new PrismaPg(getPool()),
  }));
}

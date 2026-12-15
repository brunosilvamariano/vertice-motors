import { prismaCli } from "./lib/prisma-cli";
import { execFileSync } from "node:child_process";
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
execFileSync(
  process.execPath,
  [prismaCli, "migrate", "deploy"],
  { stdio: "inherit" },
);
console.log(
  "Migrações Prisma aplicadas. Nenhum anúncio ou cliente fictício foi importado.",
);

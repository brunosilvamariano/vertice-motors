import { execFileSync } from "node:child_process";
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
execFileSync(
  process.execPath,
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  { stdio: "inherit" },
);
console.log(
  "Migrações Prisma aplicadas. Nenhum anúncio ou cliente fictício foi importado.",
);

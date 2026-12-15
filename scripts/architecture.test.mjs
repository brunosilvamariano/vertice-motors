import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
}
const site = JSON.parse(readFileSync("apps/site-revenda/package.json"));
for (const dep of [
  "pg",
  "prisma",
  "@prisma/client",
  "@prisma/adapter-pg",
  "better-auth",
  "@vercel/blob",
])
  assert.ok(
    !site.dependencies[dep] && !site.devDependencies[dep],
    `Site cannot depend on ${dep}`,
  );
for (const file of [
  ...files("apps/site-revenda/src"),
  ...files("packages/compartilhado/src"),
].filter((f) => /\.[cm]?[jt]sx?$/.test(f))) {
  const source = readFileSync(file, "utf8");
  assert.ok(
    !/from\s+["'](?:pg|prisma|@prisma\/[^"']+|better-auth[^"']*|@vercel\/blob)["']/.test(
      source,
    ),
    file,
  );
  assert.ok(
    !/DATABASE_URL|BETTER_AUTH_SECRET|BLOB_READ_WRITE_TOKEN|apps\/gestao|features\/(?:admin|security|customers|team)\//.test(
      source,
    ),
    file,
  );
}
assert.ok(!existsSync("apps/site-revenda/prisma"));
assert.ok(!existsSync("apps/site-revenda/src/app/api/auth"));
assert.ok(existsSync("apps/gestao/prisma/schema.prisma"));
for (const app of ["gestao", "site-revenda"]) {
  const pkg = JSON.parse(readFileSync(`apps/${app}/package.json`));
  assert.ok(pkg.scripts.build && pkg.scripts.dev);
  assert.ok(existsSync(`apps/${app}/next.config.ts`));
}
console.log(
  "Arquitetura: aplicações independentes; site e pacote público sem banco, autenticação ou módulos privados.",
);

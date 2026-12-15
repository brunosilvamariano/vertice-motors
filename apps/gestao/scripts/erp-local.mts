import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
const run = (...args: string[]) =>
  execFileSync("docker", args, { stdio: "inherit" });
if (!existsSync(".env.local")) {
  const password = randomBytes(24).toString("hex");
  writeFileSync(
    ".env.local",
    `DATABASE_URL=postgresql://vertice:${password}@127.0.0.1:55439/vertice\nSITE_PUBLIC_URL=http://127.0.0.1:3000\nBETTER_AUTH_URL=http://127.0.0.1:3001\nBETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}\n`,
    { flag: "wx" },
  );
  writeFileSync(
    ".erp-postgres.env",
    `POSTGRES_USER=vertice\nPOSTGRES_PASSWORD=${password}\nPOSTGRES_DB=vertice\n`,
    { flag: "wx" },
  );
} else if (!existsSync(".erp-postgres.env"))
  throw new Error(
    "Já existe .env.local. Configure .erp-postgres.env com as mesmas credenciais; nenhum arquivo existente foi sobrescrito.",
  );
if (!readFileSync(".env.local", "utf8").includes("@127.0.0.1:55439/vertice"))
  throw new Error(
    "A configuração existente não aponta para o banco Docker local esperado. Não será alterada.",
  );
run("volume", "create", "vertice-erp-dev-data");
const containers = execFileSync(
  "docker",
  ["ps", "-a", "--filter", "name=^/vertice-erp-dev$", "--format", "{{.Names}}"],
  { encoding: "utf8" },
).trim();
if (containers) {
  const meta = JSON.parse(
    execFileSync("docker", ["inspect", "vertice-erp-dev"], {
      encoding: "utf8",
    }),
  )[0];
  if (!meta.Config.Labels?.["com.docker.compose.project"]) {
    if (
      meta.Config.Image !== "postgres:17-alpine" ||
      !meta.Mounts.some(
        (m: { Name: string; Destination: string }) =>
          m.Name === "vertice-erp-dev-data" &&
          m.Destination === "/var/lib/postgresql/data",
      )
    )
      throw new Error(
        "Existe um contêiner com o mesmo nome e configuração diferente. Nenhuma alteração realizada.",
      );
    // Recria somente o contêiner conhecido. O volume persistente não é removido.
    run("stop", "vertice-erp-dev");
    run("rm", "vertice-erp-dev");
  }
}
run("compose", "up", "-d", "--wait");
console.log(
  "PostgreSQL local pronto. Volume persistente preservado. Execute npm run erp:setup e npm run erp:bootstrap.",
);

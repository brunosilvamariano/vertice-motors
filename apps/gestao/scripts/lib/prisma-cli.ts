import { createRequire } from "node:module";
import { dirname, join } from "node:path";
// Resolve from this workspace even when npm hoists Prisma to the repository root.
// The package's "." export is a types facade; its CLI lives in build/index.js.
export const prismaCli = join(dirname(createRequire(import.meta.url).resolve("prisma/package.json")), "build", "index.js");

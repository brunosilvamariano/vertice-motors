import assert from "node:assert/strict";
import { parseBootstrapRole, readBootstrapRole } from "./lib/bootstrap-role";
assert.equal(parseBootstrapRole("1"), "support");
assert.equal(parseBootstrapRole(" 2 "), "owner");
assert.equal(parseBootstrapRole("Dono"), "owner");
assert.equal(parseBootstrapRole("SUPPORT"), "support");
assert.equal(parseBootstrapRole("Dono teste"), undefined);
assert.equal(parseBootstrapRole(""), undefined);
const choices = ["Dono teste", "3", "1"];
const messages: string[] = [];
assert.equal(
  await readBootstrapRole(
    async () => choices.shift()!,
    (m) => messages.push(m),
  ),
  "support",
);
assert.equal(messages.length, 2);
assert.ok(messages.every((m) => m.includes("Digite somente 1")));
let prompted = false;
assert.equal(
  await readBootstrapRole(
    async () => {
      prompted = true;
      return "2";
    },
    () => {},
    "owner",
  ),
  "owner",
);
assert.equal(prompted, false);
console.log(
  "Escolha de perfil: opções válidas, texto incorreto, nova tentativa e configuração por ambiente validados.",
);

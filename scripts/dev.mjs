import { spawn } from "node:child_process";
const npm = process.env.npm_execpath;
if (!npm) throw new Error("Execute por npm run dev.");
const children = ["gestao", "site-revenda"].map((app) =>
  spawn(
    process.execPath,
    [npm, "run", "dev", `--workspace=@clarideias/${app}`],
    { stdio: "inherit", windowsHide: true },
  ),
);
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (process.platform === "win32" && child.pid) {
      // npm starts a command shell on Windows; terminate its own descendants too.
      spawn("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], {
        windowsHide: true,
        stdio: "ignore",
      });
    } else child.kill("SIGTERM");
  }
  process.exitCode = code;
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
for (const child of children) {
  child.on("error", () => stop(1));
  child.on("exit", (code) => {
    if (!stopping) stop(code || 0);
  });
}

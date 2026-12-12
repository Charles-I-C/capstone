import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const provision = path.join(here, "provision.mjs");

for (let group = 1; group <= 5; group += 1) {
  const instance = `CAP-${String(group).padStart(2, "0")}`;
  const result = spawnSync(process.execPath, [provision, "--instance", instance], {
    cwd: path.resolve(here, ".."),
    stdio: "inherit"
  });
  if (result.status !== 0) process.exit(result.status || 1);
}

console.log("\nStart all five loopback instances:");
for (let group = 1; group <= 5; group += 1) {
  const instance = `CAP-${String(group).padStart(2, "0")}`;
  const port = 3100 + group;
  console.log(`pnpm start -- --instance ${instance} --port ${port} --bind 127.0.0.1`);
}

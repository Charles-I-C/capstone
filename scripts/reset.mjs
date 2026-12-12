import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const instance = arg("--instance", "");
if (!/^CAP-[0-9]{2}$/.test(instance)) throw new Error("Pass exactly --instance CAP-01");
const dir = path.join(root, "data", instance);
const db = path.join(dir, "app.sqlite");
console.log(`Target: ${instance}`);
console.log(`Data directory: ${dir}`);
if (!process.argv.includes("--confirm")) {
  console.log("Dry run only. No files were changed.");
  console.log("Rerun with --confirm to restore the baseline for this instance.");
  process.exit(0);
}
if (!fs.existsSync(dir)) throw new Error("Instance data directory does not exist");
if (fs.existsSync(db)) fs.unlinkSync(db);
console.log(`Removed ${instance} database. Restart the server to reseed its baseline.`);

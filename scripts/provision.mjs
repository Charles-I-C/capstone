import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const instance = arg("--instance", "CAP-01");
if (!/^CAP-[0-9]{2}$/.test(instance)) throw new Error("Instance must match CAP-01 through CAP-99");
const dir = path.join(root, "data", instance);
fs.mkdirSync(dir, { recursive: true });
const accountsPath = path.join(dir, "accounts.json");
function passwordHash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${digest}`;
}
const accounts = {
  red: crypto.randomBytes(9).toString("base64url"),
  blue: crypto.randomBytes(9).toString("base64url"),
  instructor: crypto.randomBytes(9).toString("base64url")
};
fs.writeFileSync(accountsPath, JSON.stringify({
  redPasswordHash: passwordHash(accounts.red),
  bluePasswordHash: passwordHash(accounts.blue),
  instructorPasswordHash: passwordHash(accounts.instructor)
}, null, 2), { mode: 0o600 });
console.log(`Provisioned ${instance} in ${dir}`);
console.log("Distribute credentials through a secure lab channel:");
console.log(`  red1=${accounts.red}`);
console.log(`  blue1=${accounts.blue}`);
console.log(`  instructor1=${accounts.instructor}`);
console.log("Passwords are shown once; the accounts file stores only password hashes.");


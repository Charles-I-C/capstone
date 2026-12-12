import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const server = path.join(root, "src", "server.js");

function startInstance(instance, port) {
  const child = spawn(process.execPath, [server, "--instance", instance, "--port", String(port), "--bind", "127.0.0.1"], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.on("data", () => {});
  child.stderr.on("data", () => {});
  return child;
}

async function waitForHealth(port, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return response.json();
    } catch {
      // The process may still be starting.
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Instance on port ${port} did not become healthy`);
}

async function login(base, username, password) {
  const response = await fetch(`${base}/api/session/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) throw new Error(`Login failed for ${username}: ${response.status}`);
  return response.headers.get("set-cookie")?.split(";")[0];
}

function passwordHash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${digest}`;
}

for (const instance of ["CAP-51", "CAP-52"]) {
  const dir = path.join(root, "data", instance);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "accounts.json"), JSON.stringify({
    redPasswordHash: passwordHash("red-pass"),
    bluePasswordHash: passwordHash("blue-pass"),
    instructorPasswordHash: passwordHash("instructor-pass")
  }));
}

const a = startInstance("CAP-51", 3151);
const b = startInstance("CAP-52", 3152);

try {
  const healthA = await waitForHealth(3151);
  const healthB = await waitForHealth(3152);
  if (healthA.instanceId !== "CAP-51" || healthB.instanceId !== "CAP-52") {
    throw new Error("Instance health identities did not remain isolated");
  }

  const redACookie = await login("http://127.0.0.1:3151", "red1", "red-pass");
  await fetch("http://127.0.0.1:3151/api/tickets/102", {
    headers: { Cookie: redACookie }
  });

  const blueACookie = await login("http://127.0.0.1:3151", "blue1", "blue-pass");
  const blueBCookie = await login("http://127.0.0.1:3152", "blue1", "blue-pass");

  const eventsA = await (await fetch("http://127.0.0.1:3151/api/blue/events", {
    headers: { Cookie: blueACookie }
  })).json();
  const eventsB = await (await fetch("http://127.0.0.1:3152/api/blue/events", {
    headers: { Cookie: blueBCookie }
  })).json();

  if (!eventsA.some(event => event.instance_id === "CAP-51")) {
    throw new Error("CAP-51 did not receive its own event");
  }
  if (eventsB.some(event => event.instance_id === "CAP-51")) {
    throw new Error("CAP-52 received a CAP-51 event");
  }

  const redAEvents = await fetch("http://127.0.0.1:3151/api/blue/events", {
    headers: { Cookie: redACookie }
  });
  if (redAEvents.status !== 403) throw new Error("Red unexpectedly accessed Blue events");

  console.log("Isolation verification passed:");
  console.log("- CAP-51 and CAP-52 health identities remain separate");
  console.log("- Red cannot access Blue events");
  console.log("- CAP-51 event data is absent from CAP-52");
} finally {
  a.kill("SIGTERM");
  b.kill("SIGTERM");
  fs.rmSync(path.join(root, "data", "CAP-51"), { recursive: true, force: true });
  fs.rmSync(path.join(root, "data", "CAP-52"), { recursive: true, force: true });
}

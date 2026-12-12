import express from "express";
import initSqlJs from "sql.js";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { vulnerableTicketRead, patchedTicketRead } from "./modules/tickets/access-control.js";
import { vulnerableSearch, patchedSearch } from "./modules/search/query.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const instanceId = readArg("--instance", process.env.CAPSTONE_INSTANCE || "CAP-01");
const port = Number(readArg("--port", process.env.CAPSTONE_PORT || "3101"));
const bind = readArg("--bind", process.env.CAPSTONE_BIND || "127.0.0.1");
const networkMode = bind === "127.0.0.1" ? "local-loopback" : "private-network";

if (!/^CAP-[0-9]{2}$/.test(instanceId)) throw new Error("Instance must match CAP-01 through CAP-99");
if (!["127.0.0.1", "localhost"].includes(bind)) {
  throw new Error("Wildcard/public binds are rejected. Use an explicitly instructor-approved private interface.");
}
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port");

const dataDir = path.join(projectRoot, "data", instanceId);
fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, "app.sqlite");
const accountsFile = path.join(dataDir, "accounts.json");

const SQL = await initSqlJs({
  locateFile: file => path.join(projectRoot, "node_modules", "sql.js", "dist", file)
});

const db = fs.existsSync(dbFile)
  ? new SQL.Database(new Uint8Array(fs.readFileSync(dbFile)))
  : new SQL.Database();

function saveDb() {
  fs.writeFileSync(dbFile, Buffer.from(db.export()));
}

function firstRow(sql, params = []) {
  const result = db.exec(sql, params);
  return result.length ? Object.fromEntries(result[0].columns.map((column, i) => [column, result[0].values[0]?.[i]])) : null;
}

function allRows(sql, params = []) {
  const result = db.exec(sql, params);
  return result.length ? result[0].values.map(values => Object.fromEntries(result[0].columns.map((column, i) => [column, values[i]]))) : [];
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${digest}`;
}

function verifyPassword(password, encoded) {
  const [scheme, salt, digest] = String(encoded).split("$");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const expected = Buffer.from(digest, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(expected, actual);
}

function seedDatabase() {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT UNIQUE, display_name TEXT,
    role TEXT, password_hash TEXT, team TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY, owner_id INTEGER, title TEXT, category TEXT,
    body TEXT, status TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY, name TEXT, category TEXT, owner_team TEXT, description TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS findings (
    id TEXT PRIMARY KEY, instance_id TEXT, reporter TEXT, title TEXT, feature TEXT,
    issue_category TEXT, impact TEXT, evidence TEXT, reproduction TEXT,
    status TEXT, created_at TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, created_at TEXT, instance_id TEXT, actor TEXT,
    category TEXT, route TEXT, outcome TEXT, severity TEXT,
    correlation_id TEXT, summary TEXT, metadata TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS triage_notes (
    id TEXT PRIMARY KEY, event_id TEXT, finding_id TEXT, instance_id TEXT,
    actor TEXT, note TEXT, created_at TEXT
  );`);
  db.run(`CREATE TABLE IF NOT EXISTS retest_records (
    id TEXT PRIMARY KEY, finding_id TEXT, instance_id TEXT, red_actor TEXT,
    negative_test TEXT, positive_control TEXT, result TEXT, evidence TEXT,
    created_at TEXT
  );`);

  if (!firstRow("SELECT id FROM users LIMIT 1")) {
    let credentials = null;
    if (fs.existsSync(accountsFile)) {
      credentials = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
    } else {
      credentials = {
        red: "red-pass",
        blue: "blue-pass",
        instructor: "instructor-pass"
      };
    }
    db.run("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)", [1, "red1", "Red Analyst 1", "red", hashPassword(credentials.red), "CAP-A"]);
    db.run("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)", [2, "blue1", "Blue Defender 1", "blue", hashPassword(credentials.blue), "CAP-A"]);
    db.run("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)", [3, "instructor1", "Training Instructor", "instructor", hashPassword(credentials.instructor), "CAP-A"]);
  } else if (fs.existsSync(accountsFile)) {
    const credentials = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
    db.run("UPDATE users SET password_hash = ? WHERE username = ?", [hashPassword(credentials.red), "red1"]);
    db.run("UPDATE users SET password_hash = ? WHERE username = ?", [hashPassword(credentials.blue), "blue1"]);
    db.run("UPDATE users SET password_hash = ? WHERE username = ?", [hashPassword(credentials.instructor), "instructor1"]);
  }

  if (!firstRow("SELECT id FROM tickets LIMIT 1")) {
    db.run("INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?)", [101, 1, "Laptop cannot join domain", "endpoint", "Synthetic endpoint reports a local join error.", "open"]);
    db.run("INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?)", [102, 2, "Printer queue delay", "service", "Synthetic printer queue is delayed.", "open"]);
    db.run("INSERT INTO tickets VALUES (?, ?, ?, ?, ?, ?)", [103, 1, "Test application access", "access", "Synthetic account needs a training application.", "open"]);
  }
  if (!firstRow("SELECT id FROM assets LIMIT 1")) {
    db.run("INSERT INTO assets VALUES (?, ?, ?, ?, ?)", [1, "Training Notebook 1", "asset", "Team-A", "Synthetic notebook inventory record"]);
    db.run("INSERT INTO assets VALUES (?, ?, ?, ?, ?)", [2, "Training Notebook 2", "asset", "Team-B", "Synthetic notebook inventory record"]);
    db.run("INSERT INTO assets VALUES (?, ?, ?, ?, ?)", [3, "Classroom Projector", "asset", "Team-A", "Synthetic projector inventory record"]);
  }
  saveDb();
}

seedDatabase();

const sessions = new Map();
const subscribers = new Map();
const searchCounters = new Map();
const events = [];
const limiterThreshold = 5;
const limiterWindowMs = 30_000;

function randomId(prefix, bytes = 8) {
  return `${prefix}-${crypto.randomBytes(bytes).toString("hex")}`;
}

function currentSession(req) {
  const match = (req.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith("mod_session="));
  if (!match) return null;
  const token = decodeURIComponent(match.slice("mod_session=".length));
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() >= session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function requireRole(...roles) {
  return (req, res, next) => {
    const session = currentSession(req);
    if (!session) return res.status(401).json({ error: "Authentication required" });
    if (!roles.includes(session.role)) return res.status(403).json({ error: "Forbidden" });
    req.actor = session;
    next();
  };
}

function protectedOrigin(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  try {
    const allowed = `http://${req.headers.host}`;
    if (origin !== allowed) return res.status(403).json({ error: "Invalid request origin" });
  } catch {
    return res.status(403).json({ error: "Invalid request origin" });
  }
  next();
}

function emitEvent({ actor, category, route, outcome, severity = "low", summary, metadata = {} }) {
  const event = {
    id: randomId("evt"),
    createdAt: new Date().toISOString(),
    instanceId,
    actor,
    category,
    route,
    outcome,
    severity,
    correlationId: randomId("corr", 6),
    summary,
    metadata
  };
  events.push(event);
  while (events.length > 200) events.shift();
  db.run(
    "INSERT OR REPLACE INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [event.id, event.createdAt, event.instanceId, event.actor, event.category, event.route,
      event.outcome, event.severity, event.correlationId, event.summary, JSON.stringify(event.metadata)]
  );
  saveDb();
  for (const response of subscribers.values()) {
    try {
      response.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch {
      // The subscriber is removed when the connection closes.
    }
  }
  return event;
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use(protectedOrigin);
  app.use((req, res, next) => {
    res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.use(express.static(path.join(projectRoot, "public")));

  app.get(["/", "/workspace", "/tickets", "/search", "/findings", "/blue", "/help"], (req, res) => {
    res.sendFile(path.join(projectRoot, "public", "index.html"));
  });

  app.get("/health", (req, res) => {
    res.json({ ok: true, instanceId, networkMode, version: "1.0.0" });
  });

  app.post("/api/session/login", (req, res) => {
    const username = String(req.body?.username || "").slice(0, 80);
    const password = String(req.body?.password || "").slice(0, 160);
    const user = firstRow("SELECT * FROM users WHERE username = ?", [username]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = crypto.randomBytes(32).toString("base64url");
    sessions.set(token, { id: user.id, username: user.username, role: user.role, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
    res.setHeader("Set-Cookie", `mod_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict${networkMode === "local-loopback" ? "" : "; Secure"}`);
    res.json({ role: user.role, displayName: user.display_name, instanceId });
  });

  app.post("/api/session/logout", (req, res) => {
    const session = currentSession(req);
    if (session) {
      const match = (req.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith("mod_session="));
      if (match) sessions.delete(decodeURIComponent(match.slice("mod_session=".length)));
    }
    res.setHeader("Set-Cookie", "mod_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict");
    res.json({ ok: true });
  });

  app.get("/api/session", (req, res) => {
    const session = currentSession(req);
    if (!session) return res.status(401).json({ error: "Authentication required" });
    res.json({ role: session.role, username: session.username, instanceId });
  });

  app.get("/api/tickets", requireRole("red", "blue", "instructor"), (req, res) => {
    const rows = req.actor.role === "red"
      ? allRows("SELECT id, owner_id, title, category, status FROM tickets WHERE owner_id = ?", [req.actor.id])
      : allRows("SELECT id, owner_id, title, category, status FROM tickets");
    res.json(rows);
  });

  app.get("/api/tickets/:id", requireRole("red", "blue", "instructor"), (req, res) => {
    const patchEnabled = req.query.patch === "1";
    const ticketRows = patchEnabled
      ? patchedTicketRead(db, req.params.id, req.actor)
      : vulnerableTicketRead(db, req.params.id);
    if (!ticketRows?.length) {
      if (patchEnabled) return res.status(403).json({ error: "Forbidden" });
      return res.status(404).json({ error: "Ticket not found" });
    }

    const columns = ["id", "owner_id", "title", "category", "body", "status"];
    const row = Array.isArray(ticketRows[0]) ? Object.fromEntries(columns.map((c, i) => [c, ticketRows[0][i]])) : ticketRows[0];

    const unowned = Number(row.owner_id) !== Number(req.actor.id);
    if (unowned && req.actor.role === "red") {
      emitEvent({
        actor: req.actor.username,
        category: "CROSS_OWNER_TICKET_READ",
        route: "GET /api/tickets/:id",
        outcome: "vulnerable-baseline-returned-unowned-fake-ticket",
        severity: "medium",
        summary: "The baseline returned a fictional ticket outside the current user's ownership.",
        metadata: { objectType: "ticket", resultCount: 1 }
      });
    } else if (patchEnabled && unowned) {
      emitEvent({
        actor: req.actor.username,
        category: "AUTHORIZATION_DENIED",
        route: "GET /api/tickets/:id",
        outcome: "request-blocked",
        severity: "low",
        summary: "The patched authorization check denied a ticket outside the user's ownership.",
        metadata: { objectType: "ticket", resultCount: 0 }
      });
      return res.status(403).json({ error: "Forbidden" });
    }
    res.json(row);
  });

  app.get("/api/search", requireRole("red", "blue", "instructor"), (req, res) => {
    const term = String(req.query.q || "");
    if (term.length > 60) return res.status(400).json({ error: "Search term is limited to 60 characters" });
    let counter = searchCounters.get(req.actor.username) || { count: 0, resetAt: Date.now() + limiterWindowMs };
    if (Date.now() >= counter.resetAt) counter = { count: 0, resetAt: Date.now() + limiterWindowMs };
    counter.count += 1;
    searchCounters.set(req.actor.username, counter);
    if (counter.count > limiterThreshold) {
      const retryAfter = Math.ceil((counter.resetAt - Date.now()) / 1000);
      res.setHeader("Retry-After", String(Math.max(retryAfter, 1)));
      emitEvent({
        actor: req.actor.username, category: "RATE_LIMITED", route: "GET /api/search",
        outcome: "http-429", severity: "low",
        summary: "The repeated-search session limiter returned HTTP 429.",
        metadata: { resultCount: 0 }
      });
      return res.status(429).json({ error: "Rate limit reached", retryAfter });
    }

    const patchEnabled = req.query.patch === "1";
    let values;
    try {
      values = patchEnabled ? patchedSearch(db, term) : vulnerableSearch(db, term);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
    res.json({ patchEnabled, resultCount: values.length, rows: values });
  });

  app.post("/api/findings", requireRole("red"), (req, res) => {
    const fields = ["title", "feature", "issueCategory", "impact", "evidence", "reproduction"];
    for (const field of fields) {
      if (!req.body?.[field] || String(req.body[field]).length > 2000) {
        return res.status(400).json({ error: `Invalid ${field}` });
      }
    }
    const id = randomId("finding", 6);
    db.run("INSERT INTO findings VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [id, instanceId, req.actor.username, String(req.body.title).slice(0, 160),
        String(req.body.feature).slice(0, 160), String(req.body.issueCategory).slice(0, 80),
        String(req.body.impact).slice(0, 2000), String(req.body.evidence).slice(0, 2000),
        String(req.body.reproduction).slice(0, 2000), "submitted", new Date().toISOString()]);
    saveDb();
    res.status(201).json({ id, status: "submitted" });
  });

  app.get("/api/findings/:id", requireRole("red", "blue", "instructor"), (req, res) => {
    const finding = firstRow("SELECT * FROM findings WHERE id = ? AND instance_id = ?", [req.params.id, instanceId]);
    if (!finding) return res.status(404).json({ error: "Finding not found" });
    res.json(finding);
  });

  app.get("/api/findings", requireRole("red", "blue", "instructor"), (req, res) => {
    if (req.actor.role === "red") {
      const rows = allRows("SELECT * FROM findings WHERE instance_id = ? AND reporter = ? ORDER BY created_at DESC", [instanceId, req.actor.username]);
      return res.json(rows);
    }
    const rows = allRows("SELECT * FROM findings WHERE instance_id = ? ORDER BY created_at DESC", [instanceId]);
    res.json(rows);
  });

  app.post("/api/findings/:id/retest", requireRole("red"), (req, res) => {
    const finding = firstRow("SELECT id FROM findings WHERE id = ? AND instance_id = ? AND reporter = ?", [req.params.id, instanceId, req.actor.username]);
    if (!finding) return res.status(404).json({ error: "Finding not found" });
    const result = String(req.body?.result || "");
    if (!["fixed", "partially_fixed", "not_fixed"].includes(result)) {
      return res.status(400).json({ error: "Retest result must be fixed, partially_fixed, or not_fixed" });
    }
    const negativeTest = String(req.body?.negativeTest || "").trim().slice(0, 2000);
    const positiveControl = String(req.body?.positiveControl || "").trim().slice(0, 2000);
    const evidence = String(req.body?.evidence || "").trim().slice(0, 2000);
    if (!negativeTest || !positiveControl || !evidence) {
      return res.status(400).json({ error: "Negative test, positive control, and evidence are required" });
    }
    const id = randomId("retest", 6);
    db.run(
      "INSERT INTO retest_records VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [id, req.params.id, instanceId, req.actor.username, negativeTest, positiveControl, result, evidence, new Date().toISOString()]
    );
    db.run("UPDATE findings SET status = ? WHERE id = ? AND instance_id = ?", [result === "fixed" ? "verified" : "unresolved", req.params.id, instanceId]);
    saveDb();
    res.status(201).json({ id, findingId: req.params.id, result });
  });

  app.get("/api/blue/events", requireRole("blue", "instructor"), (req, res) => {
    const rows = allRows("SELECT * FROM events WHERE instance_id = ? ORDER BY created_at DESC LIMIT 200", [instanceId]);
    res.json(rows.map(row => {
      const acknowledgement = firstRow(
        "SELECT id, created_at FROM triage_notes WHERE event_id = ? AND instance_id = ? ORDER BY created_at DESC LIMIT 1",
        [row.id, instanceId]
      );
      return {
        ...row,
        metadata: JSON.parse(row.metadata || "{}"),
        acknowledged: Boolean(acknowledgement),
        acknowledgedAt: acknowledgement?.created_at || null
      };
    }));
  });

  app.get("/api/blue/events/stream", requireRole("blue", "instructor"), (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    const subscriberId = randomId("sub", 6);
    subscribers.set(subscriberId, res);
    res.write(": connected\n\n");
    req.on("close", () => subscribers.delete(subscriberId));
  });

  app.post("/api/blue/events/:id/acknowledge", requireRole("blue", "instructor"), (req, res) => {
    const event = firstRow("SELECT id FROM events WHERE id = ? AND instance_id = ?", [req.params.id, instanceId]);
    if (!event) return res.status(404).json({ error: "Event not found" });
    const note = String(req.body?.note || "").trim().slice(0, 500);
    const findingId = String(req.body?.findingId || "").trim().slice(0, 100);
    const id = randomId("triage", 6);
    db.run(
      "INSERT INTO triage_notes VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, req.params.id, findingId, instanceId, req.actor.username, note, new Date().toISOString()]
    );
    saveDb();
    res.status(201).json({ id, eventId: req.params.id, status: "acknowledged" });
  });

  app.patch("/api/blue/findings/:id/status", requireRole("blue", "instructor"), (req, res) => {
    const allowed = new Set(["submitted", "acknowledged", "investigating", "remediation_in_progress", "ready_for_retest", "verified", "unresolved", "closed"]);
    const status = String(req.body?.status || "");
    if (!allowed.has(status)) return res.status(400).json({ error: "Invalid status" });
    const finding = firstRow("SELECT id FROM findings WHERE id = ? AND instance_id = ?", [req.params.id, instanceId]);
    if (!finding) return res.status(404).json({ error: "Finding not found" });
    db.run("UPDATE findings SET status = ? WHERE id = ? AND instance_id = ?", [status, req.params.id, instanceId]);
    saveDb();
    res.json({ id: req.params.id, status });
  });

  app.post("/api/easter-egg", (req, res) => {
    const session = currentSession(req);
    if (!session) return res.status(401).json({ error: "Authentication required" });
    res.json({ ok: true });
  });

  app.use((req, res) => res.status(404).json({ error: "Not found" }));
  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const app = createApp();
  app.listen(port, bind, () => {
    console.log(`Meridian Operations Desk running at http://${bind}:${port}`);
    console.log(`Instance: ${instanceId} | Mode: ${networkMode}`);
  });
}

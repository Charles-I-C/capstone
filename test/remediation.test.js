import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { patchedTicketRead } from "../src/modules/tickets/access-control.js";
import { patchedSearch } from "../src/modules/search/query.js";
import { patchedOperationsSummary } from "../src/modules/operations/summary.js";

async function db() {
  const SQL = await initSqlJs();
  const database = new SQL.Database();
  database.run("CREATE TABLE tickets (id INTEGER, owner_id INTEGER, title TEXT, category TEXT, body TEXT, status TEXT)");
  database.run("INSERT INTO tickets VALUES (101, 1, 'Own ticket', 'access', 'fake', 'open')");
  database.run("INSERT INTO tickets VALUES (102, 2, 'Other ticket', 'access', 'fake', 'open')");
  database.run("CREATE TABLE assets (id INTEGER, name TEXT, category TEXT, owner_team TEXT, description TEXT)");
  database.run("INSERT INTO assets VALUES (1, 'Training Notebook 1', 'asset', 'Team-A', 'fake')");
  database.run("INSERT INTO assets VALUES (2, 'Training Notebook 2', 'asset', 'Team-B', 'fake')");
  return database;
}

test("patched ticket handler allows owner and denies cross-owner", async () => {
  const database = await db();
  const red = { id: 1, role: "red", username: "red1" };
  assert.equal(patchedTicketRead(database, "101", red).length, 1);
  assert.deepEqual(patchedTicketRead(database, "102", red), []);
});

test("patched search blocks injection shape and preserves ordinary search", async () => {
  const database = await db();
  assert.equal(patchedSearch(database, "' OR 1=1 --").length, 0);
  const ordinary = patchedSearch(database, "Notebook");
  assert.equal(ordinary.length, 2);
});

test("patched operations summary allows Instructor and denies Red", async () => {
  const database = await db();
  const red = { id: 1, role: "red", username: "red1" };
  const instructor = { id: 3, role: "instructor", username: "instructor1" };
  assert.equal(patchedOperationsSummary(database, red), null);
  assert.equal(patchedOperationsSummary(database, instructor).scope, "synthetic-fake-data");
});

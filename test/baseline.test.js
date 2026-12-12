import test from "node:test";
import assert from "node:assert/strict";
import initSqlJs from "sql.js";
import { vulnerableTicketRead } from "../src/modules/tickets/access-control.js";
import { vulnerableSearch } from "../src/modules/search/query.js";
import { baselineOperationsSummary } from "../src/modules/operations/summary.js";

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

test("baseline ticket handler demonstrates an unowned fake ticket read", async () => {
  const database = await db();
  const result = vulnerableTicketRead(database, "102");
  assert.equal(result[0].values.length, 1);
  assert.equal(result[0].values[0][0], 102);
});

test("baseline search demonstrates a bounded SQL interpolation exercise", async () => {
  const database = await db();
  const result = vulnerableSearch(database, "' OR 1=1 --");
  assert.equal(result.length, 2);
});

test("baseline operations summary does not enforce Instructor role", async () => {
  const database = await db();
  const result = baselineOperationsSummary(database);
  assert.equal(result.syntheticTicketCount, 2);
  assert.equal(result.syntheticAssetCount, 2);
});

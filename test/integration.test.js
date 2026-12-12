import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createApp } from "../src/server.js";

test("server health, login, patch, and role boundaries work", async () => {
  const app = createApp();
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.instanceId, process.env.CAPSTONE_INSTANCE || "CAP-01");

    const accountsPath = path.resolve("data", "CAP-01", "accounts.json");
    const accounts = fs.existsSync(accountsPath)
      ? JSON.parse(fs.readFileSync(accountsPath, "utf8"))
      : { red: "red-pass", blue: "blue-pass" };
    const login = await fetch(`${base}/api/session/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "red1", password: accounts.red })
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);

    const own = await fetch(`${base}/api/tickets/101?patch=1`, { headers: { Cookie: cookie } });
    assert.equal(own.status, 200);

    const denied = await fetch(`${base}/api/tickets/102?patch=1`, { headers: { Cookie: cookie } });
    assert.equal(denied.status, 403);

    const redEvents = await fetch(`${base}/api/blue/events`, { headers: { Cookie: cookie } });
    assert.equal(redEvents.status, 403);

    await fetch(`${base}/api/tickets/102`, { headers: { Cookie: cookie } });
    const blueAccounts = fs.existsSync(accountsPath)
      ? JSON.parse(fs.readFileSync(accountsPath, "utf8"))
      : { blue: "blue-pass" };
    const blueLogin = await fetch(`${base}/api/session/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "blue1", password: blueAccounts.blue })
    });
    assert.equal(blueLogin.status, 200);
    const blueCookie = blueLogin.headers.get("set-cookie")?.split(";")[0];

    const eventsResponse = await fetch(`${base}/api/blue/events`, { headers: { Cookie: blueCookie } });
    assert.equal(eventsResponse.status, 200);
    const events = await eventsResponse.json();
    assert.ok(events.some(event => event.category === "CROSS_OWNER_TICKET_READ"));

    const eventId = events.find(event => event.category === "CROSS_OWNER_TICKET_READ").id;
    const acknowledge = await fetch(`${base}/api/blue/events/${eventId}/acknowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: blueCookie },
      body: JSON.stringify({ note: "Reviewed in integration test." })
    });
    assert.equal(acknowledge.status, 201);

    const finding = await fetch(`${base}/api/findings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        title: "Cross-owner ticket exposure",
        feature: "Ticket detail",
        issueCategory: "Authorization",
        impact: "A normal user could observe another synthetic user's ticket.",
        evidence: "Baseline returned a synthetic unowned fake ticket.",
        reproduction: "Request fake ticket 102 as the CAP-01 Red account."
      })
    });
    assert.equal(finding.status, 201);
    const findingBody = await finding.json();

    const retest = await fetch(`${base}/api/findings/${findingBody.id}/retest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        result: "fixed",
        negativeTest: "Request fake ticket 102 with patch mode and receive 403.",
        positiveControl: "Request fake ticket 101 with patch mode and receive 200.",
        evidence: "The patched route denied the unowned ticket and allowed the owned ticket."
      })
    });
    assert.equal(retest.status, 201);

    const ordinary = await fetch(`${base}/api/search?q=Notebook&patch=1`, { headers: { Cookie: cookie } });
    assert.equal(ordinary.status, 200);
    const searchBody = await ordinary.json();
    assert.equal(searchBody.resultCount, 2);

    for (let i = 0; i < 5; i += 1) {
      const response = await fetch(`${base}/api/search?q=Notebook&patch=1`, { headers: { Cookie: cookie } });
      if (i < 4) assert.equal(response.status, 200);
    }
    const limited = await fetch(`${base}/api/search?q=Notebook&patch=1`, { headers: { Cookie: cookie } });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

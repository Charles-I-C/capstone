let session = null;
let instanceId = "";
let eventSource = null;

function setText(id, text) { document.getElementById(id).textContent = text; }

async function api(path, options = {}) {
  const response = await fetch(path, { credentials: "same-origin", ...options });
  const data = await response.json().catch(() => ({ error: "Invalid response" }));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function showView(name) {
  document.querySelectorAll(".view-panel").forEach(panel => panel.hidden = true);
  const panel = document.getElementById(name + "Panel");
  if (panel) panel.hidden = false;
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === name));
  const titles = {
    workspace: "Workspace overview",
    tickets: "Support tickets",
    search: "Asset search",
    operations: "Operations summary",
    findings: "Submit a finding",
    blue: "Event timeline"
  };
  setText("pageTitle", titles[name] || "Workspace overview");
  if (name === "tickets") loadTickets();
  if (name === "blue") loadEvents();
  if (name === "workspace") loadCompletion();
  if (name === "findings") {
    loadFindings();
    loadFindingEvents();
  }
  history.replaceState(null, "", "/" + (name === "workspace" ? "workspace" : name));
}

async function loadTickets() {
  try {
    const tickets = await api("/api/tickets");
    const table = document.createElement("table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["ID", "Title", "Category", "Status"].forEach(label => {
      const th = document.createElement("th");
      th.textContent = label;
      th.scope = "col";
      headRow.append(th);
    });
    thead.append(headRow);
    const tbody = document.createElement("tbody");
    tickets.forEach(ticket => {
      const row = document.createElement("tr");
      [ticket.id, ticket.title, ticket.category, ticket.status].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        if (value === ticket.id) cell.className = "ticket-id";
        row.append(cell);
      });
      tbody.append(row);
    });
    table.append(thead, tbody);
    const container = document.getElementById("ticketList");
    container.replaceChildren(table);
  } catch (error) {
    setText("ticketList", error.message);
  }
}

async function loadFindings() {
  try {
    const findings = await api("/api/findings");
    const container = document.getElementById("findingList");
    container.replaceChildren();
    if (!findings.length) {
      const empty = document.createElement("p");
      empty.textContent = "No findings submitted for this instance.";
      container.append(empty);
      return;
    }
    const list = document.createElement("div");
    list.className = "finding-history-list";
    findings.forEach(finding => {
      const row = document.createElement("div");
      row.className = "finding-history-row";
      const title = document.createElement("strong");
      title.textContent = `${finding.id} · ${finding.title}`;
      const status = document.createElement("span");
      status.className = "badge neutral";
      status.textContent = finding.status;
      row.append(title, status);
      list.append(row);
    });
    container.append(list);
  } catch (error) {
    setText("findingList", error.message);
  }
}

async function loadCompletion() {
  try {
    const findings = await api("/api/findings");
    let checks = [];
    if (session && ["blue", "instructor"].includes(session.role)) {
      checks = await api("/api/blue/checks");
    }
    const container = document.getElementById("completionStatus");
    container.replaceChildren();
    const challenges = ["ticket", "search", "operations"];
    challenges.forEach(challenge => {
      const finding = findings.find(item => item.challenge === challenge);
      const row = document.createElement("div");
      row.className = "completion-row";
      const label = document.createElement("strong");
      label.textContent = challenge[0].toUpperCase() + challenge.slice(1);
      const status = document.createElement("span");
      status.textContent = finding?.status || "Not reported";
      row.append(label, status);
      container.append(row);
    });
    if (checks.length) {
      const checkRow = document.createElement("div");
      checkRow.className = "completion-row";
      const label = document.createElement("strong");
      label.textContent = "Latest Blue checks";
      const status = document.createElement("span");
      status.textContent = `${checks[0].status} · ${checks[0].created_at}`;
      checkRow.append(label, status);
      container.append(checkRow);
    }
  } catch (error) {
    setText("completionStatus", error.message);
  }
}

async function loadFindingEvents() {
  try {
    const events = await api("/api/events");
    const select = document.getElementById("findingEvent");
    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a safe event";
    select.append(placeholder);
    events.forEach(event => {
      const option = document.createElement("option");
      option.value = event.id;
      option.textContent = `${event.category} · ${event.created_at}`;
      select.append(option);
    });
  } catch (error) {
    setText("findingStatus", error.message);
  }
}

async function loadEvents() {
  try {
    const events = await api("/api/blue/events");
    setText("workspaceEventCount", String(events.length));
    const container = document.getElementById("eventList");
    container.replaceChildren();
    if (!events.length) {
      const empty = document.createElement("p");
      empty.textContent = "No safe events recorded yet.";
      container.append(empty);
    }
    events.forEach(event => {
      const card = document.createElement("article");
      card.className = "event-card";
      const category = document.createElement("p");
      category.className = "event-category";
      category.textContent = event.category;
      const time = document.createElement("p");
      time.className = "event-time";
      time.textContent = event.created_at;
      const summary = document.createElement("p");
      summary.textContent = event.summary;
      const identity = document.createElement("p");
      identity.textContent = `Event ${event.id} · ${event.category} · Finding ${event.findingId || "not linked"} · ${event.acknowledged ? "Acknowledged" : "New"}`;
      const actions = document.createElement("div");
      actions.className = "event-actions";
      const acknowledge = document.createElement("button");
      acknowledge.type = "button";
      acknowledge.className = "secondary-button";
      acknowledge.textContent = event.acknowledged ? "Acknowledged" : "Acknowledge";
      acknowledge.disabled = Boolean(event.acknowledged);
      acknowledge.addEventListener("click", async () => {
        try {
          await api(`/api/blue/events/${encodeURIComponent(event.id)}/acknowledge`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ note: "Alert acknowledged by Blue." })
          });
          acknowledge.textContent = "Acknowledged";
          acknowledge.disabled = true;
        } catch (error) {
          acknowledge.textContent = error.message;
        }
      });
      actions.append(acknowledge);
      card.append(category, time, summary, identity, actions);
      container.append(card);
    });
  } catch (error) {
    setText("eventList", error.message);
  }
}

function connectSse() {
  if (eventSource) eventSource.close();
  setText("streamStatus", "Reconnecting");
  eventSource = new EventSource("/api/blue/events/stream");
  eventSource.onopen = () => {
    setText("streamStatus", "Live");
    setText("streamNote", "Connected to this instance's Blue event stream.");
  };
  eventSource.onmessage = () => loadEvents();
  eventSource.onerror = () => {
    setText("streamStatus", "Offline");
    setText("streamNote", "Stream disconnected. Refresh the timeline or reload the page.");
  };
}

async function refreshSession() {
  try {
    session = await api("/api/session");
    instanceId = session.instanceId;
    setText("instanceLabel", `${instanceId} · local training instance`);
    setText("authInstanceLabel", `${instanceId} · Ready`);
    setText("roleLabel", `Signed in as ${session.role}`);
    setText("workspaceInstance", instanceId);
    setText("workspaceRole", session.role[0].toUpperCase() + session.role.slice(1));
    document.getElementById("loginView").hidden = true;
    document.getElementById("appView").hidden = false;
    document.querySelectorAll(".red-only").forEach(el => el.hidden = session.role !== "red");
    document.querySelectorAll(".blue-only").forEach(el => el.hidden = !["blue", "instructor"].includes(session.role));
    if (["blue", "instructor"].includes(session.role)) connectSse();
    loadCompletion();
  } catch {
    document.getElementById("loginView").hidden = false;
    document.getElementById("appView").hidden = true;
    try {
      const health = await api("/health");
      setText("authInstanceLabel", `${health.instanceId} · Ready`);
    } catch {
      setText("authInstanceLabel", "Instance unavailable");
    }
  }
}

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  try {
    const result = await api("/api/session/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    setText("loginStatus", `Signed in as ${result.role}`);
    await refreshSession();
  } catch (error) {
    setText("loginStatus", error.message);
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  await api("/api/session/logout", { method: "POST" });
  if (eventSource) eventSource.close();
  session = null;
  document.getElementById("loginView").hidden = false;
  document.getElementById("appView").hidden = true;
});

document.querySelectorAll(".nav-item").forEach(button =>
  button.addEventListener("click", () => {
    showView(button.dataset.view);
    document.querySelector(".sidebar").classList.remove("open");
    document.body.classList.remove("sidebar-open");
    document.getElementById("menuButton").setAttribute("aria-expanded", "false");
  })
);

document.getElementById("menuButton").addEventListener("click", () => {
  const sidebar = document.querySelector(".sidebar");
  const open = sidebar.classList.toggle("open");
  document.body.classList.toggle("sidebar-open", open);
  document.getElementById("menuButton").setAttribute("aria-expanded", String(open));
});

document.getElementById("sidebarBackdrop").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.remove("open");
  document.body.classList.remove("sidebar-open");
  document.getElementById("menuButton").setAttribute("aria-expanded", "false");
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  document.querySelector(".sidebar").classList.remove("open");
  document.body.classList.remove("sidebar-open");
  document.getElementById("menuButton").setAttribute("aria-expanded", "false");
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 760) {
    document.querySelector(".sidebar").classList.remove("open");
    document.body.classList.remove("sidebar-open");
    document.getElementById("menuButton").setAttribute("aria-expanded", "false");
  }
});

document.getElementById("searchForm").addEventListener("submit", async event => {
  event.preventDefault();
  const q = document.getElementById("searchQuery").value;
  try {
    const result = await api(`/api/search?q=${encodeURIComponent(q)}`);
    setText("searchStatus", `${result.resultCount} result(s).`);
    const table = document.createElement("table");
    const headRow = document.createElement("tr");
    ["ID", "Asset", "Category", "Team"].forEach(label => {
      const th = document.createElement("th");
      th.textContent = label;
      headRow.append(th);
    });
    table.append(headRow);
    result.rows.forEach(row => {
      const values = Array.isArray(row) ? row : [row.id, row.name, row.category, row.owner_team];
      const tr = document.createElement("tr");
      values.forEach((value, index) => {
        const td = document.createElement("td");
        td.textContent = value;
        if (index === 0) td.className = "ticket-id";
        tr.append(td);
      });
      table.append(tr);
    });
    const wrapper = document.createElement("div");
    wrapper.className = "search-results-table";
    wrapper.append(table);
    document.getElementById("searchResults").replaceChildren(wrapper);
  } catch (error) {
    setText("searchStatus", error.message);
  }
});

document.getElementById("findingForm").addEventListener("submit", async event => {
  event.preventDefault();
  const body = {
    title: document.getElementById("findingTitle").value,
    feature: document.getElementById("findingFeature").value,
    issueCategory: document.getElementById("findingCategory").value,
    impact: document.getElementById("findingImpact").value,
    evidence: document.getElementById("findingEvidence").value,
    reproduction: document.getElementById("findingReproduction").value,
    challenge: document.getElementById("findingChallenge").value,
    eventId: document.getElementById("findingEvent").value
  };
  try {
    const finding = await api("/api/findings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    setText("findingStatus", `Finding submitted: ${finding.id}`);
    event.target.reset();
  } catch (error) {
    setText("findingStatus", error.message);
  }
});

document.getElementById("retestForm").addEventListener("submit", async event => {
  event.preventDefault();
  const findingId = document.getElementById("retestFindingId").value.trim();
  const body = {
    result: document.getElementById("retestResult").value,
    negativeTest: document.getElementById("negativeTest").value,
    positiveControl: document.getElementById("positiveControl").value,
    evidence: document.getElementById("retestEvidence").value
  };
  try {
    const record = await api(`/api/findings/${encodeURIComponent(findingId)}/retest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    setText("retestStatus", `Retest recorded: ${record.result}`);
    event.target.reset();
    loadFindings();
  } catch (error) {
    setText("retestStatus", error.message);
  }
});

let ticketHint = 0;
const ticketHints = [
  "Hint 1: Compare which tickets appear in your list with which ticket details your account can request.",
  "Hint 2: Change the ticket ID and compare a ticket you own with a different synthetic owner's ticket.",
  "Hint 3: Inspect src/modules/tickets/access-control.js. The live readTicket export must check ownership on the server."
];
document.getElementById("ticketNextHint").addEventListener("click", () => {
  ticketHint = Math.min(ticketHint + 1, ticketHints.length - 1);
  setText("ticketHintText", ticketHints[ticketHint]);
});

let searchHint = 0;
const searchHints = [
  "Hint 1: Compare an ordinary search with the app-provided boundary test.",
  "Hint 2: The boundary test uses ' OR 1=1 --. Keep the SQL structure fixed and compare the returned count.",
  "Hint 3: Inspect src/modules/search/query.js. The live searchAssets export must bind the search value as data."
];
document.getElementById("searchNextHint").addEventListener("click", () => {
  searchHint = Math.min(searchHint + 1, searchHints.length - 1);
  setText("searchHintText", searchHints[searchHint]);
});

let operationsHint = 0;
const operationsHints = [
  "Hint 1: This operation is intended for a particular role. Compare what Red can invoke with what the server should allow.",
  "Hint 2: Compare Red and Instructor responses to the operations summary test. The server must make the role decision.",
  "Hint 3: Inspect src/modules/operations/summary.js. The live operationsSummary export must reject Red and allow only Instructor."
];
document.getElementById("nextHint").addEventListener("click", () => {
  operationsHint = Math.min(operationsHint + 1, operationsHints.length - 1);
  setText("hintText", operationsHints[operationsHint]);
});

document.getElementById("operationsTest").addEventListener("click", async () => {
  try {
    const result = await api("/api/operations/summary");
    setText("operationsStatus", "Response received.");
    setText("operationsResult", JSON.stringify(result, null, 2));
  } catch (error) {
    setText("operationsStatus", error.message);
    setText("operationsResult", "");
  }
});

document.getElementById("runBlueChecks").addEventListener("click", async () => {
  try {
    const result = await api("/api/blue/checks/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    setText("blueStatus", `Blue checks ${result.status}. ${result.checks.filter(check => check.pass).length}/${result.checks.length} passed.`);
  } catch (error) {
    setText("blueStatus", error.message);
  }
});

document.getElementById("resetPreview").addEventListener("click", async () => {
  try {
    const preview = await api("/api/instance/reset-preview");
    const confirmed = window.confirm(
      `Reset instance ${preview.instanceId}? This removes ${preview.removes.join(", ")}. Account credentials are retained.`
    );
    if (!confirmed) return;
    const exact = window.confirm(`Confirm reset of ${preview.instanceId} only.`);
    if (!exact) return;
    const result = await api("/api/instance/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: true, instanceId: preview.instanceId })
    });
    setText("blueStatus", result.message);
  } catch (error) {
    setText("blueStatus", error.message);
  }
});

document.getElementById("versionButton").addEventListener("click", async () => {
  let currentInstance = instanceId;
  if (!currentInstance) {
    try {
      const health = await api("/health");
      currentInstance = health.instanceId;
    } catch {
      currentInstance = "CAP-UNKNOWN";
    }
  }
  setText("supastarMessage",
    `Supastar was here. You found the developer's signature. ${currentInstance}: note where you found it, then explain why hidden text is not a security control.`);
  document.getElementById("supastarDialog").showModal();
});

refreshSession();

# Student-guide source report: Meridian Operations Desk

**Inspection scope:** Read-only review of the current code, configuration, tests, and existing documentation on 12 December 2026. No repository files were changed during that inspection. No external-system requests were made.  
**Status labels:** **Verified from source** means the current code implements it; **Verified by running** means it was run during inspection; **Described in existing documentation only** means the docs say it works but it was not rerun; **Not found / needs instructor confirmation** means the feature is absent or unsettled.

## 1. What students are building and learning

Meridian is a local Express web app for a fictional support desk. It uses synthetic tickets and assets, and is intended to support a Red/Blue finding, triage, patch, and retest exercise. **Verified from source:** the app, roles, routes, sample data, and challenge handlers are in [`server.js`](../src/server.js).

- **Red goal — Verified from source:** as the `red` account, identify a bounded ticket-authorization issue and test the fixed asset-search route; submit a finding and later record a retest.
- **Blue goal — Verified from source:** review safe event summaries, acknowledge an event, and inspect the server-side challenge handlers.
- **Challenge 1: ticket object authorization.** The baseline route retrieves a ticket by ID without checking ownership; the patched handler checks ownership for Red. Implementations are `vulnerableTicketRead` and `patchedTicketRead` in [`access-control.js`](../src/modules/tickets/access-control.js). The route chooses between them based on `?patch=1` in [`server.js`](../src/server.js).
- **Challenge 2: SQL injection in fixed asset search.** The baseline interpolates `q` into a fixed query; the patched handler uses a bound parameter. Both are in [`query.js`](../src/modules/search/query.js). Search is limited to 60 input characters and 20 results. The route also chooses baseline or patched behavior using `?patch=1` in [`server.js`](../src/server.js).
- **Important behavior distinction — Verified from source:** the “Use patched query” checkbox and `?patch=1` select prewritten secure handlers. They do **not** apply a Blue code patch or prove that Blue changed the source. Authentication/session features are present as app foundations; a separate authentication exploit challenge is **not found**.
- **Rate limit — Verified from source:** search allows five requests per 30-second window per username; the next request returns `429` and `Retry-After`. It emits a `RATE_LIMITED` event, not a successful-search event. It is not a fix for either challenge.
- **Identity and Easter egg — Verified from source:** server accounts have Red, Blue, and Instructor roles. The server assigns an instance ID such as `CAP-01`. The footer version control reveals “Supastar” and inserts that instance ID; the phrase is in client code, so it is not a secret or credential. See [`app.js`](../public/js/app.js).

The sample users and tickets are seeded in code; ticket `101` and `103` belong to Red user ID 1, while `102` belongs to user ID 2. The seed logic is in [`server.js`](../src/server.js).

## 2. Requirements and setup

### Runtime and services

- **Verified from source:** `package.json` declares Node `>=24.0.0`, pnpm `12.3.4`, Express `5.1.0`, and sql.js `1.13.0`. The root `.node-version` says `24.20.0`; the README also specifies Node `24.20.0`. See [`package.json`](../package.json) and the repository [`.node-version`](../../.node-version).
- **Verified from source:** sql.js is stored as a per-instance SQLite-compatible database; no separate database server, Docker, Redis, or external service is required.
- **Described in existing documentation only:** Windows and Kali/Linux are listed as supported. This inspection tested Windows only.
- **Verified from source:** run from the `capstone` directory. The repository-root `package.json` is a generic scaffold and its `test` script intentionally fails; do not run project commands from the repository root.

### Install and setup

**Windows PowerShell** — from the repository root:

```powershell
Set-Location 'C:\Users\TRAVIS WAYNE\Documents\Ihifix\Cohort_3\code_base\red-blue-capstone\capstone'
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

**Kali/Linux shell** — from the repository root:

```bash
cd /path/to/red-blue-capstone/capstone
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

The commands are in the [capstone README](../README.md). **Described in existing documentation only:** install was not run during this read-only inspection.

Provision one instance:

```text
pnpm lab:provision -- --instance CAP-01
```

The command creates `capstone/data/CAP-01/accounts.json` with random role passwords and prints them to the instructor’s console. The instructor should distribute them securely. Do not paste passwords into findings, screenshots, or shared chat. Re-running provisioning generates new passwords; distribute the new credentials to the pair.

**Verified from source:** if the account file is absent, source code has fallback demo passwords `red-pass`, `blue-pass`, and `instructor-pass`. These are unsuitable for class distribution. Provision the instance first and use its generated credentials.

### Start, health check, stop, and reset

Start the server (same command in PowerShell and Bash; run from `capstone/`):

```text
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
```

Open `http://127.0.0.1:3101`. Health endpoint: `http://127.0.0.1:3101/health`. **Verified from source:** health returns the server’s instance ID, network mode, version, and status. Stop with **Ctrl+C**.

For reset, stop the instance first, then inspect the target:

```text
pnpm lab:reset -- --instance CAP-01
```

That is a dry run. To remove only its database and reseed on next start:

```text
pnpm lab:reset -- --instance CAP-01 --confirm
```

**Verified from source:** reset removes only `data/CAP-01/app.sqlite`; it leaves `accounts.json`. Stop the process before reset as a manual safeguard; the script does not verify that the process is stopped.

### Tests and supported package scripts

Run from `capstone/`:

```text
pnpm check
pnpm test:baseline
pnpm test:remediation
pnpm test:integration
pnpm test
```

`check` performs syntax checks on the server and challenge modules; it does not check the browser JavaScript. `test` runs all three test files, including integration tests. **Verified from source:** the integration suite starts the app and writes findings/events/retests into the instance database, so it was not run under the no-files-modified constraint. The [package scripts](../package.json) also include `lab:provision-five` and `lab:verify-isolation`.

### Host, ports, environment, and runtime files

- **Verified from source:** defaults are instance `CAP-01`, port `3101`, bind `127.0.0.1`; arguments `--instance`, `--port`, and `--bind` override environment values `CAPSTONE_INSTANCE`, `CAPSTONE_PORT`, and `CAPSTONE_BIND`. See startup configuration in [`server.js`](../src/server.js).
- **Verified from source:** only `127.0.0.1` and `localhost` are accepted bind values; other addresses, including wildcard/LAN binds, are rejected.
- Runtime files are under `capstone/data/CAP-xx/`: `accounts.json` and `app.sqlite`. Sessions, active SSE connections, and the search limiter are in memory.
- **Verified from source:** choose another free port with `--port`, but do not run two processes against the same instance directory/database concurrently.
- If start reports a port conflict, stop the old process with Ctrl+C or select another unused port. If login fails, check the exact instance and credentials file; re-provision only if the instructor can securely redistribute the new passwords.
- **Not found / needs instructor confirmation:** LAN access from separate laptops is not currently supported by the server’s bind validation.

## 3. How Red and Blue connect

- **Verified from source:** Red and Blue must open the **same running process**, same URL, and same instance ID to share the database and live events. Separate local instances do not share alerts.
- The instructor provisions and starts the server. Both students sign in from their own browser session at the same URL with their assigned username/password, for example `red1` and `blue1`.
- Confirm the pair assignment by checking the instance label in the app or `/health`. Both should see the same `CAP-xx`.
- **Verified from source:** bind defaults to loopback. `127.0.0.1` on a second laptop means that second laptop itself; it does not connect to the host laptop. The app rejects non-loopback private addresses. Thus both roles currently need browsers on the same host computer, or an instructor-approved network feature must be implemented.
- **Not found / needs instructor confirmation:** no student-facing assignment roster or cross-instance confirmation workflow exists. Share only the instance ID and URL, never another pair’s credentials.

## 4. Red Team workflow

Use only the instructor-assigned local URL and synthetic records, as required by [rules of engagement](./rules-of-engagement.md).

1. **Confirm scope and sign in.**  
   Open the assigned URL, verify the `CAP-xx` label, and sign in as the provisioned Red account. The app shows `Signed in as red`. Do not record the password or session cookie.

2. **Review tickets.**  
   Select **Tickets**. **Verified from source:** Red’s list query shows tickets owned by the signed-in Red user; it omits ticket `102`, which belongs to the other synthetic user.

3. **Test ticket ownership in baseline mode.**  
   In the same signed-in browser, open:

   ```text
   http://127.0.0.1:3101/api/tickets/102
   ```

   Substitute the assigned host/port if different. **Expected baseline:** HTTP 200 with the synthetic ticket. Capture only the ticket ID, route, status, and safe summary—no cookies or unrelated personal data. This observation emits a `CROSS_OWNER_TICKET_READ` event for Blue.

4. **Compare the prewritten patched handler.**  
   Open:

   ```text
   http://127.0.0.1:3101/api/tickets/102?patch=1
   ```

   **Expected:** HTTP 403. Also test the positive control `.../api/tickets/101?patch=1`, which should return Red’s own synthetic ticket. **Important:** this URL parameter selects a prewritten handler; it does not mean Blue has patched the source.

5. **Test the fixed asset search.**  
   Select **Search**. Search ordinary term `Notebook` first. The code seeds two matching synthetic assets. The baseline regression test contains the bounded injection-shaped string `' OR 1=1 --`; use it only in this assigned local app if the instructor has approved that test. With the patch checkbox off, the test expects two rows; with **Use patched query** on, it expects zero for that string. Ordinary `Notebook` search should still return two rows in patched mode. Record term category and result count, not session data.

   **Verified from source:** successful search results do not create an alert. The event appears for this feature only if its limiter returns `429`.

6. **Submit a finding.**  
   Select **Findings** and fill title, affected feature, issue category, impact, safe evidence summary, and approved reproduction outline. Submit and record the displayed finding ID. Do not include passwords, cookies, tokens, or arbitrary uploads. The form/API has no severity field.

7. **Hand off to Blue.**  
   Communicate the finding ID and event category/time through the instructor-approved class channel. The app does not automatically connect the finding record to the event: the current UI does not provide finding-to-event linking.

## 5. Blue Team workflow

1. **Sign in to the same instance.**  
   Use the provisioned Blue account at exactly the same host/port and verify the same `CAP-xx`.

2. **Review the event timeline.**  
   Select **Blue alerts**. **Verified from source:** the browser fetches Blue events and subscribes to an authenticated SSE route. A Red cross-owner ticket read emits an event. The Blue UI currently displays category, event timestamp, and summary; it does **not** display the event ID, route, or outcome, even though the API returns them.

3. **Acknowledge.**  
   Click **Acknowledge** on the event. The frontend submits a fixed note (“Alert acknowledged by Blue.”). **Verified from source:** the server stores the acknowledgement as a row in `triage_notes`; the Blue events API derives `acknowledged` and `acknowledgedAt` from that table. This is code-level evidence that acknowledgement should persist across refresh and process restart because the table is stored in `app.sqlite`.

   **Described in existing documentation only:** previous build-status notes say the acknowledgement endpoint was covered by integration tests. In this inspection, the integration suite was not run, nor was acknowledgement persistence after a restart tested. The UI does not offer a custom triage note or finding ID entry.

4. **Investigate the code.**  
   Relevant files:
   - Ticket behavior: [`access-control.js`](../src/modules/tickets/access-control.js), functions `vulnerableTicketRead` and `patchedTicketRead`.
   - Route selection: [`server.js`](../src/server.js).
   - Search behavior: [`query.js`](../src/modules/search/query.js), functions `vulnerableSearch` and `patchedSearch`.
   - Search route selection: [`server.js`](../src/server.js).

5. **Patch reality check.**  
   **Not found / needs instructor confirmation:** no Blue UI action changes the code or permanently selects the patched function. Acknowledging an event and the `PATCH /api/blue/findings/:id/status` API change triage state only; they do not fix either vulnerability. The UI does not expose that status API. The checkbox selects the existing patched handler for one request. A real Blue code-patch exercise therefore needs a defined manual edit workflow and confirmation that the server uses the patched handler without relying on `?patch=1`.

6. **Tests Blue can run.**  
   `pnpm test:remediation` runs in-memory handler tests for owner/other-owner behavior and patched search behavior. The full integration suite also exercises endpoints, finding submission, acknowledgement, retest, and limiter; however, it writes to `capstone/data/CAP-01/app.sqlite`, and was not run in this inspection. None of these tests prove that a student’s source edit has become the default behavior unless that route behavior is changed and tested.

## 6. Red retest and completion evidence

- **Negative ticket test:** `GET /api/tickets/102?patch=1` should return 403.
- **Positive ticket control:** `GET /api/tickets/101?patch=1` should return 200.
- **Negative search test:** in patched mode, the approved test string returns zero rows.
- **Positive search control:** `Notebook` returns the two synthetic matches.
- **Verified from source:** Findings UI provides a retest form requiring finding ID, result (`fixed`, `partially_fixed`, `not_fixed`), negative test, positive control, and evidence. The server stores a `retest_records` row and changes finding status to `verified` if fixed, otherwise `unresolved`. Both partial and not-fixed map to unresolved. There is no retest-history read API or export.
- **Verified from source:** finding IDs are generated and can be listed for the Red reporter. Event IDs are generated by the server, but the Blue UI does not render them.
- No screenshot upload, file attachment, downloadable report, or portfolio export is implemented.
- **Described in existing documentation only:** the planning report asks for a Red finding, Blue patch note, retest record, team timeline, and individual reflection. [`report-templates.md`](./report-templates.md) currently covers Red finding, Blue response, and retest fields only; the app has no individual reflection or team-timeline form.
- Evidence of a genuine source fix would require the relevant route to use the patched handler by default, the baseline exploit case to fail, and the positive control to continue working. Acknowledgement, a triage status, or `?patch=1` alone is not proof of a code patch.

## 7. Instance isolation and reset

- **Verified from source:** one process owns one instance ID, one database path, in-memory sessions, SSE subscribers, and limiter map. Database and accounts use `capstone/data/CAP-xx/`.
- **Described in existing documentation only:** `pnpm lab:provision-five` creates CAP-01 through CAP-05 and prints launch commands using ports 3101–3105. It was not run during this inspection because it creates account/data files.
- `pnpm lab:verify-isolation` starts two temporary processes using CAP-51/CAP-52, generates events, checks Blue event lists and Red’s denial from the Blue-events API, then removes those temporary directories. **Described in existing documentation only:** [build-status.md](./build-status.md) records a previous pass; it was not rerun because it creates and deletes files.
- **Not found / needs instructor confirmation:** no test was found that attempts a cross-instance reset, cross-instance SSE subscription, or cross-instance finding access. The isolation script tests event-list separation, not the SSE channel itself. It tests two temporary instances, not all five classroom instances.
- **Verified from source:** reset requires one exact `CAP-xx` argument, displays the target path, defaults to dry-run, and removes only that instance’s database with `--confirm`. It does not erase another instance. Stop the target server first; the script does not enforce this.

## 8. Troubleshooting

- **Install failure — Described in existing documentation only:** check Node `24.20.0`, pnpm `12.3.4`, correct working directory (`capstone/`), then run `pnpm install --frozen-lockfile`. This install command was not run now.
- **Wrong Node/pnpm — Verified by running:** compare `node --version` and `pnpm --version` with the versions above. Both matched in this inspection.
- **Port conflict — Described in existing documentation only:** stop the old process with Ctrl+C or choose a free port, e.g. `--port 3102`. Ensure that port is not already assigned to another process.
- **Server fails to start — Verified from source:** check the instance format, valid port, and bind. The source accepts `CAP-xx` and only `127.0.0.1`/`localhost`; it will throw for other bind addresses. Confirm dependencies were installed from `capstone/`.
- **Login/role mismatch — Verified from source:** use the role username created by provisioning and credentials from that exact instance’s `accounts.json`; role is server-assigned. Re-provisioning changes credentials and should be coordinated by the instructor.
- **Blue gets no event — Verified from source:** Red and Blue must use the same process/URL; baseline ticket `102` must actually return to Red to generate the cross-owner event. A successful search does not create an event. The UI loads events on entering Blue and updates on SSE; reload the page if needed.
- **Browser shows old sign-in/session — Verified from source:** sessions are memory-only and expire after eight hours. Restarting the process invalidates them; sign in again. Findings/events/triage are in the database and remain until reset.
- **429 — Verified from source:** stop requests and wait for the 30-second window to expire; the sixth request in the window receives `429` and `Retry-After`. The limiter is keyed by username, not unique browser session despite the docs’ “per-session” phrasing.
- **Reset/data issue — Verified from source:** stop the process, run dry-run, confirm the printed instance path, then use `--confirm`. The database is deleted; account credentials are retained.
- **Windows/Linux shell differences — Described in existing documentation only:** PowerShell uses `Set-Location '...\capstone'`; Bash uses `cd /path/to/.../capstone`. The package commands are otherwise the same. Kali-specific behavior was not tested.

## 9. Verification record and gaps

### Commands run in this inspection

| Command/check | Result |
|---|---|
| `node --version` | `v24.20.0` |
| `pnpm --version` | `12.3.4` |
| `git --no-pager status --short --branch` | Exit code 128; workspace is not a Git repository |
| `pnpm check` | Passed; syntax checks for server and two challenge modules |
| `pnpm test:baseline` | Passed: 2 tests |
| `pnpm test:remediation` | Passed: 2 tests |
| `node --check public\js\app.js` | Passed |
| `node --check scripts\provision.mjs`, `provision-five.mjs`, `reset.mjs`, `verify-isolation.mjs` | Passed |
| Local `GET http://127.0.0.1:3101/health` | No process responded |
| `pnpm install --frozen-lockfile` | Not run in this inspection; existing documentation records a previous pass |
| `pnpm test:integration` / `pnpm test` | Not run: integration tests write to the instance database |
| `pnpm lab:verify-isolation` / `pnpm lab:provision-five` | Not run: these create/remove instance files |
| `pnpm audit --prod` | Not run in this inspection; prior build status documents a previous no-known-vulnerabilities result |

All tests run here used local code and in-memory SQL fixtures. No external systems or public targets were contacted.

### Coverage and readiness gaps

- **Full browser Red → Blue acknowledgement → source patch → Red retest:** not completed or independently verified in this inspection. The user previously reported using the UI, but that does not verify a persistent source patch; current UI selects prewritten patched behavior per request.
- **Windows and Kali/Linux:** Windows runtime and tests were checked; Kali/Linux was not.
- **Five-instance isolation:** not tested in this inspection. Existing documentation reports provisioning five and testing two isolated processes. The available isolation script does not cover cross-instance reset or SSE.
- **Accessibility:** no browser or keyboard-only checks were run in this inspection. CSS/HTML contain responsive styles and focus rules, but that is not an accessibility audit.
- **Instructor decisions:** Week 1–3 learning outcomes, approved Week 4 test cases, whether LAN use is needed, evidence-retention/reset policy, credential distribution, and role rotation remain unsettled. The curriculum map explicitly marks topics as candidates in [`curriculum-map.md`](./curriculum-map.md).
- **Guides:** the student guide is brief and does not supply the exact test inputs/URLs; facilitator guide describes five loopback instances. The report templates do not cover every deliverable in the planning report.

### Key source references

- Routes, seed data, sessions, events, finding/retest storage, roles: [`server.js`](../src/server.js)
- Vulnerable and patched authorization: [`access-control.js`](../src/modules/tickets/access-control.js)
- Vulnerable and patched search: [`query.js`](../src/modules/search/query.js)
- Provision/reset/isolation scripts: [`scripts/`](../scripts)
- Automated tests: [`test/`](../test)
- UI navigation and actions: [`app.js`](../public/js/app.js)
- Existing setup instructions: [`README.md`](../README.md)

## Student guide readiness

**Draft with clearly marked unknowns.** The environment setup and bounded Red test cases can be documented from current code. Before presenting the Blue workflow as a real remediation exercise, the instructor should resolve the mismatch between the UI’s patch-mode switch and an actual source-code patch, then verify the complete same-instance workflow and platform checks.

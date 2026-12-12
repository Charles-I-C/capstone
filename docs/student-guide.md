# Student Guide

Run every command from the repository root. Do not use `cd capstone`; the app is at the root.

## Setup

1. Install Node 24.20.0 and pnpm 12.3.4.
2. Run `pnpm install --frozen-lockfile`.
3. Ask the instructor to run `pnpm lab:provision -- --instance CAP-01`.
4. Use the password the terminal shows once; passwords are not stored as plaintext.
5. Start with `pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1`.
6. Open `http://127.0.0.1:3101` and confirm the same `CAP-01` header.

## Red

1. Sign in with `red1`.
2. Open Tickets and compare your list with ticket detail requests. Test `/api/tickets/102` and ticket `101` as the normal control.
3. Open Search and compare ordinary `Notebook` results with the instructor-approved boundary test.
4. Open Operations and run the operations-summary test.
5. Open each progressive hint only as needed. Hint 3 reveals the relevant source file.
6. Submit a finding, select its matching safe event, and record the generated finding ID.
7. Do not record passwords, cookies, tokens, or full request headers.

## Blue

1. Sign in with `blue1`.
2. Open Blue alerts and acknowledge the Red event. Acknowledgement records the Blue pseudonym and timestamp.
3. Inspect the source named by the Blue remediation panel:
   - `src/modules/tickets/access-control.js`
   - `src/modules/search/query.js`
   - `src/modules/operations/summary.js`
4. Edit the live `readTicket`, `searchAssets`, or `operationsSummary` function. Do not only hide a button or change a status label.
5. Stop the server with Ctrl+C and restart the same instance.
6. Sign in again if the session is invalidated.
7. Run **Run Blue checks**. Passing checks move findings to `Ready for Red retest`.

## Red retest

Repeat the original negative case and normal-use positive control for each fixed challenge.
Record `fixed`, `partially_fixed`, or `not_fixed` with evidence. A finding becomes `Verified`
only after Blue checks pass and the Red retest passes.

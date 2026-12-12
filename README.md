# Meridian Operations Desk

A supervised, local Week 1-4 Purple-Team capstone application using synthetic records only.
It deliberately contains three isolated teaching challenges and must not be deployed publicly.

## Prerequisites

- Windows 11 PowerShell or Kali/Linux
- Node.js 24.20.0
- pnpm 12.3.4
- No database server, Docker, Redis, or external account service

## Clone and install

Run all project commands from the repository root. There is no nested `capstone/` directory.

### Windows PowerShell

```powershell
Set-Location C:\path\to\travis-wayne\capstone
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

### Kali/Linux

```bash
cd /path/to/travis-wayne/capstone
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

## Provision and start

Provision a pair instance once:

```text
pnpm lab:provision -- --instance CAP-01
```

The command prints fresh Red, Blue, and Instructor passwords once. It writes only password
hashes to `data/CAP-01/accounts.json`. Distribute the passwords locally through a private
classroom channel.

Start the instance:

```text
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
```

Open `http://127.0.0.1:3101`. Health check:
`http://127.0.0.1:3101/health`. Stop with `Ctrl+C`.

Examples for five pairs:

```text
pnpm lab:provision-five
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
pnpm start -- --instance CAP-02 --port 3102 --bind 127.0.0.1
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
pnpm start -- --instance CAP-04 --port 3104 --bind 127.0.0.1
pnpm start -- --instance CAP-05 --port 3105 --bind 127.0.0.1
```

Every pair must use one process and the same instance ID. The app is loopback-only; separate
laptops cannot reach `127.0.0.1` on the instructor host unless an external LAN feature is
explicitly implemented and approved.

## Three Red challenges

1. Ticket object-level authorization:
   compare the Red ticket list with ticket `/api/tickets/:id`.
2. Fixed-schema asset search:
   compare ordinary search with the instructor-approved boundary test.
3. Function-level authorization:
   use the Operations summary test and compare Red with Instructor.

Red finding and retest controls are in the app. Three progressive hint panels provide offline
guidance. The first hint does not reveal the full fix.

## Blue workflow

Blue signs in, opens Blue alerts, acknowledges findings, and edits the live source:

- Ticket: `src/modules/tickets/access-control.js`
- Search: `src/modules/search/query.js`
- Operations: `src/modules/operations/summary.js`

Stop and restart the server after editing. Open Blue alerts and run **Run Blue checks**.
The runner calls the same live challenge functions used by the routes. Passing checks moves
findings to `Ready for Red retest`; Red retest determines `Verified`.

## Reset

CLI dry run:

```text
pnpm lab:reset -- --instance CAP-01
```

CLI confirmed reset:

```text
pnpm lab:reset -- --instance CAP-01 --confirm
```

The reset removes only the named instance database. Account setup remains for the instance.
The Blue UI also provides a preview and confirmation flow for the current instance.

## Scripts

```text
pnpm check
pnpm test
pnpm test:baseline
pnpm test:remediation
pnpm test:integration
pnpm lab:verify-isolation
```

Do not publish, deploy, or expose this application publicly.

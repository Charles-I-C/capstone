# Meridian Operations Desk

A supervised, local Week 1-4 Purple-Team capstone application. It deliberately contains isolated teaching vulnerabilities and must not be deployed publicly.

## Prerequisites

- Windows 11 PowerShell or Kali/Linux
- Node.js 24.20.0
- pnpm 12.3.4

## Install

```powershell
cd .\capstone
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

## Provision and run one instance

```powershell
pnpm lab:provision -- --instance CAP-01
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
```

Open `http://127.0.0.1:3101`. Health: `http://127.0.0.1:3101/health`.

Stop the server with `Ctrl+C`. Restart after Blue edits challenge code.

## Reset

```powershell
pnpm lab:reset -- --instance CAP-01
pnpm lab:reset -- --instance CAP-01 --confirm
```

Reset is instance-specific and only removes that instance's SQLite database. Generated accounts remain in the ignored `data/CAP-01/accounts.json` file.

## Scripts

- `pnpm check` - syntax checks
- `pnpm test` - all tests
- `pnpm test:baseline` - intentional vulnerable-baseline tests
- `pnpm test:remediation` - post-patch behavior tests
- `pnpm test:integration` - application integration tests
- `pnpm lab:provision-five` - provision `CAP-01` through `CAP-05`
- `pnpm lab:verify-isolation` - start two temporary instances and verify event/role isolation

Run all commands from `capstone/`.

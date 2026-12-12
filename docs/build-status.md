# Build Status

Baseline on 12 December 2026:

- Repository: the existing GitHub worktree was moved from a nested `capstone/` directory to the repository root.
- Node: v24.20.0
- pnpm: 12.3.4
- Existing package scripts: none
- Existing tests: none
- Week 1-3 outcomes: not supplied; placeholders required
- Public hosting: not used

Verification on 12 December 2026:

- `pnpm check`: passed
- `pnpm test`: passed, 7 tests
- `pnpm install --frozen-lockfile`: passed
- `pnpm audit --prod`: no known vulnerabilities found
- Provisioned and started `CAP-01` on `127.0.0.1:3101`; live health, login, owner allow,
  cross-owner deny, and ordinary patched search passed.
- Provisioned and started `CAP-02` on `127.0.0.1:3102`; its health endpoint reported
  `instanceId: CAP-02` while `CAP-01` remained distinct.
- `pnpm lab:reset -- --instance CAP-01 --confirm` removed only `CAP-01/app.sqlite`.
- Rebuilt the interface in a restrained shadcn-style visual system and verified that the HTML,
  CSS, and JavaScript assets all return HTTP 200 from the local server.
- Added a Blue event acknowledgement route, persisted triage note, and acknowledgement control.
- Removed the cohort attendance CSV and ignored CSV roster/attendance files in repository rules.
- Added five-instance provisioning and a live CAP-51/CAP-52 isolation verifier.
- `pnpm lab:verify-isolation`: passed, including Red Blue-route denial and cross-instance event separation.
- Updated integration tests cover finding submission and Red retest recording.
- Re-provisioned all five instances and printed the five loopback launch commands.
- Fixed provisioned credential synchronization for existing instance databases.
- Final `pnpm test`: 5 tests passed.
- Final `pnpm check`: passed.
- Final `pnpm audit --prod`: no known vulnerabilities found.
- Responsive UI refinement: added tablet breakpoints, mobile navigation backdrop, Escape/resize closing, compact small-screen cards and forms, sticky mobile actions, and horizontal-safe tables.
- App package and scripts moved to the repository root.
- Added Challenge C function-level authorization and the live operations-summary route.
- Removed `?patch=1` and the patch checkbox from student routes.
- Provisioned account files now store password hashes rather than plaintext passwords.
- `pnpm test`: passed, 7 tests after the three-challenge migration.
- Live hash-only provision/start smoke test passed on `CAP-97:3197`: health, ticket baseline 200,
  ordinary search result count 2, Red Operations summary baseline 200, and Blue checks `failed`.
- Full browser rehearsal passed on `CAP-01:3101`: Red baseline, three findings, Blue login,
  acknowledgement, live source patch, Blue checks passed, and all three Red retests verified.
- Five-instance probe passed for CAP-01 through CAP-05: each health identity was separate,
  event IDs stayed in their instance, findings stayed isolated, Red could not read Blue events,
  and cross-instance reset returned 400.
- Clean-copy install/provision/start passed on a disposable local copy; root package commands
  and hash-only provisioning were verified.
- Final root suite: 7 tests passed after fail-closed provisioning and Blue-check status guard fixes.
- Kali/Linux, full browser accessibility automation, and formal WCAG conformance were not run.

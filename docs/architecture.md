# Architecture

The application uses Express, vanilla browser assets, and sql.js in a per-instance directory.
One process owns one instance code, database file, session map, event stream, limiter, and port.

## Roles

Red may view assigned normal objects and submit findings. Blue may view events and findings.
Instructor provisioning/reset is an OS command rather than a browser route.

## Challenge boundaries

- `src/modules/tickets/access-control.js` contains the baseline and patched object-authorization functions.
- `src/modules/search/query.js` contains the baseline interpolation and patched bound-parameter functions.
- `src/modules/operations/summary.js` contains the baseline and Instructor-only function authorization functions.
- Both operate on synthetic data and fixed schemas only.

## Events

The server creates bounded in-process and SQLite events for observed outcomes. Blue receives
authenticated per-instance SSE updates and can refresh the timeline independently.

## Privacy and isolation

Events exclude raw query values, SQL, credentials, cookies, tokens, session IDs, and record
contents. Instance IDs correlate reports but are not authentication secrets.

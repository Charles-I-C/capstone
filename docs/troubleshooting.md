# Troubleshooting

Run commands from the repository root, not a `capstone/` subdirectory.

## Node or pnpm mismatch

Run the pinned versions and install from the lockfile:

```text
corepack enable
corepack prepare pnpm@12.3.4 --activate
node --version
pnpm --version
pnpm install --frozen-lockfile
```

## Port collision

Stop the process with `Ctrl+C`, choose another port, and restart with the same instance.

## Login failure

Run provisioning again for the selected instance and distribute credentials from the secure
console output. Credentials are not printed to application logs.

## 429 response

Wait for `Retry-After` or stop the repeated test. The limit is session-specific; a 429 does not
prove SQL injection or repair the vulnerable query.

## SSE disconnect

Use the refreshable timeline. Check that the browser uses the same instance and Blue role.

## Reset recovery

Run reset dry-run first. Confirm the exact instance and data directory before `--confirm`.

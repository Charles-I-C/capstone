# Facilitator Guide

## Prepare

1. Provision one process for each pair:
   `pnpm lab:provision -- --instance CAP-01`
   For a five-pair exercise, run:
   `pnpm lab:provision-five`
2. Distribute the generated account file credentials through a secure local channel.
3. Start each instance on a separate loopback port.
4. Verify `GET /health` identifies the assigned instance and mode.

Example five-instance recipe:

```text
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
pnpm start -- --instance CAP-02 --port 3102 --bind 127.0.0.1
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
pnpm start -- --instance CAP-04 --port 3104 --bind 127.0.0.1
pnpm start -- --instance CAP-05 --port 3105 --bind 127.0.0.1
```

## Exercise

Confirm pair roles, assign approved tests, rehearse the event stream, supervise the Blue patch,
and have Red complete both negative and positive retest controls.

## Reset

Use the dry-run command, verify target instance and directory, then confirm:

```text
pnpm lab:reset -- --instance CAP-01
pnpm lab:reset -- --instance CAP-01 --confirm
```

Never reset an instance not named by the command.

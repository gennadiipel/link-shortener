# Local development and testing

Run commands from the repository root. See the [README](../README.md#run-locally)
for both startup modes. They share ports and database volumes, so stop one
before starting the other. The API applies migrations automatically.

Stop the full stack with `docker compose down`. For host hot reload, stop both
dev servers with Ctrl+C, then run `bun run infra:down`. Both commands keep the
data volumes.

## Configuration

- For **Docker Compose**, copy [`.env.example`](../.env.example) to `.env` if you
  need to override the defaults. Match the database credentials to any existing
  Postgres volume.
- For **host hot reload**, put overrides for [`config/local.env`](../config/local.env)
  in `config/.env.local`. Match `DATABASE_URL` to the Compose Postgres credentials.
  For a different frontend origin, set `CLIENT_ORIGIN` for both the host API and
  Compose.

| Variable | Local default | Purpose |
| --- | --- | --- |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Browser origin allowed by the API and destination for the proxy's 404 redirect |
| `PUBLIC_BASE_URL` | `http://localhost:8080` | Origin in issued short links |
| `VITE_API_URL` | `http://localhost:8080/api` | API base URL built into the frontend |

The [AWS deployment script](deployment.md) sets the CloudFront URL for all three.
For a standalone frontend build, copy
[`.env.production.example`](../.env.production.example) to `.env.production`,
set the origins, and run `bun --env-file=.env.production run build`. The output is
in `apps/client/dist/client`. Serve `_shell.html` for frontend routes.

## CLI operations

These commands run in the full Compose stack's API container.

```sh
bun run cli link:create https://example.com/
bun run cli link:soft-delete abc1234
bun run cli link:delete abc1234
bun run cli cache:clear abc1234
```

Soft deletion keeps the read-only dashboard. Hard deletion removes the Postgres
row. Clearing the Redis keys lets the API populate them again on the next cache
miss.

## Tests and benchmarks

Run `bash scripts/smoke.sh` against a disposable full Compose stack. It checks
redirects and restarts Redis to exercise cache fallback and recovery.

For local load tests, use `bun run load 5k` from the host with Go 1.22 or later, or
`docker compose run --rm --build --no-deps load 5k` from the Compose network.
Either command accepts `5k`, `10k`, or `50k`, and defaults to `5k`.
Each run warms one short link, measures redirects for 30 seconds, then
soft-deletes the link. A passing run has zero failed or dropped requests and
p50 below 1 ms.

With k6 installed, run `bun run load:read:smoke` for a quick check. Run the longer
test below to exercise cache expiry and the minute-long analytics cycle.

```sh
READ_PATH_RATE=5000 READ_PATH_DURATION=75s READ_PATH_LINK_COUNT=1000 \
READ_PATH_PRE_ALLOCATED_VUS=500 READ_PATH_MAX_VUS=500 \
READ_PATH_P50_MS=1 READ_PATH_P95_MS=5 bun run load:read
```

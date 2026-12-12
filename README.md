# Lapin AMK link shortener project

This project is focused on building a web app for creating and serving short links like Bitly.

The main goal is to achieve a super low latency on a Read path (p50 <1ms at 50k RPS on a cache hit) and create a proper CI/CD pipeline using AWS for both FE and BE apps.

App's layout:

![Screenshot 1](architecture/screenshot1.png)
![Screenshot 2](architecture/screenshot2.png)

## Technical stack

The repository is a monorepo, which works on top of Turborepo (https://turborepo.dev/) and has several apps inside.

### Frontend

A frontend part is a React app, which uses a Tailwind and tools from a Tanstack project.

### Backend

A backend part is written in TypeScript and runs on Bun with Fastify. OpenResty handles public HTTP traffic. Lua serves hot redirects directly from shared memory, checks Redis on a miss, and falls back to Bun and Postgres.

### Local development

Run `docker compose up --build --wait`. Open the React app at
`http://localhost:3000`. OpenResty serves the API and short links at
`http://localhost:8080`. The API applies migrations automatically. Run
`docker compose down` to stop.

To run Bun and Vite on your machine, start the supporting containers with
`bun run infra:up`, then run `bun run dev:api` and `bun run dev:client` in
separate terminals. See [environment configuration](docs/environment.md) for
setup, switching modes, and production frontend builds.

### Read-path load test

With the local stack running, choose `5k`, `10k`, or `50k` requests per second.
The default is `5k`.

```sh
bun run load 5k
docker compose run --rm --build --no-deps load 5k
```

The terminal command uses Go 1.22 or later and reaches OpenResty through
`127.0.0.1:8080`. The Docker command reaches OpenResty directly on the Compose
network. Each run creates and warms one local short link, measures redirects
for 30 seconds, and soft-deletes the link afterward. The command reports
achieved throughput, dropped requests, and latency. It exits unsuccessfully
if any redirects fail or are dropped, or if p50 reaches 1 ms.

For a quick k6 check, use `bun run load:read:smoke`.
The k6 scenario warms one link by default and measures the redirect without
following the destination. Set `READ_PATH_LINK_COUNT=1000` for a wider set.
For example, to include a target expiration and the minute-long analytics cycle:

```sh
READ_PATH_RATE=5000 READ_PATH_DURATION=75s READ_PATH_LINK_COUNT=1000 \
READ_PATH_PRE_ALLOCATED_VUS=500 READ_PATH_MAX_VUS=500 \
READ_PATH_P50_MS=1 READ_PATH_P95_MS=5 bun run load:read
```

### Data storage

New links are written to Postgres first, then cached as `url:{code}` and
`opens:{code}` in Redis. OpenResty keeps hot immutable targets in a bounded
shared-memory L1 cache for 60 seconds. A cold L1 lookup reads the target and
counter together with Redis MGET. Both cache tiers count the redirect in
shared memory and flush asynchronously. L1 hits need no network I/O. Every minute the
API scans cumulative Redis counters and raises Postgres counts to the latest
snapshot. A failed update retries on the next pass without clearing Redis.
The proxy pipelines up to 128 counter writes per batch. A connection failure before sending preserves pending counts. An ambiguous batch reply can lose opens, and confirmed Redis command errors retry.
The count is eventually consistent and best effort: proxy or Redis crashes can
lose increments that have not reached durable storage. The API repairs Redis
misses from Postgres, and a temporary cache or analytics failure does not
prevent resolution of a durable link.

## Workspace packages

Internal code is scoped under `@lapinamk-ls/*`. `@lapinamk-ls/domain` contains
link business rules and repository ports, `@lapinamk-ls/database` contains
Kysely/Postgres persistence and migrations, `@lapinamk-ls/cache` owns Redis
key operations, and `@lapinamk-ls/cli` contains operational commands. Create a
link locally after starting infrastructure with:

```sh
bun run cli link:create https://example.com
```

Operational commands use the seven-character short code:

```sh
bun run cli link:delete abc1234
bun run cli link:soft-delete abc1234
bun run cli cache:clear abc1234
```

`link:delete` removes the Postgres row and both Redis keys. `link:soft-delete`
keeps the row with `is_deleted = true`, captures the current Redis opens count,
and clears Redis; deleted links return `404` after OpenResty's target entry
expires. `cache:clear` only removes the two Redis keys. Its purge is one-time:
a later cache repair can recreate them. Redis failures
make delete commands fail so they can be retried.

`POST /api/links` accepts `{ "targetUrl": "https://example.com" }` and returns
the new public short URL plus a manager code. Store the manager code when it is
returned: the client saves the result in session storage and opens
`/dashboard/<short-code>?secretCode=<private-edit-code>`. Both manage-link forms open this same route.

`GET /api/links/<short-code>/dashboard?secretCode=<private-edit-code>` checks the credentials
against a Postgres link and returns `{ shortUrl, targetUrl, opens, isDeleted }`.
Soft-deleted links retain an authenticated, read-only dashboard with copy actions
and navigation to other links.
The opens count is a decimal string containing the latest persisted snapshot.
This request does not count as a link open or access Redis. Invalid credentials
and missing links return the same `404`; dashboard navigation then opens
the frontend’s `/404` page. Responses use `Cache-Control: no-store` and do not
include the private edit code. Service failures leave a retryable dashboard error.

`DELETE /api/links/<short-code>?secretCode=<private-edit-code>` soft-deletes the
link after checking the same credentials. The browser asks for confirmation,
then refreshes the dashboard in place. The API preserves the greater persisted
or cached click count and clears both Redis keys. A failed count read stops
before deletion; failed cache cleanup can be retried with the same credentials,
including after the row has been marked deleted. Successful deletion returns
`204`. The proxy’s existing target cache may continue redirecting for up to
60 seconds. The proxy sends unavailable public links to the frontend’s `/404`
page. Rows and their dashboard credentials remain stored.

## Architecture diagrams

### Read path

```mermaid
sequenceDiagram
  actor User
  participant Client
  participant Nginx
  participant Redis
  participant Bun
  participant Postgres

  User->>Client: Opens a short link
  Client->>Nginx: GET /abc1234

  opt OpenResty L1 hit
    Nginx->>Nginx: Increment shared-memory opens
    Nginx-->>Client: 302 Redirect
  end

  opt L1 miss, Redis hit
    Nginx->>Redis: MGET target and counter
    Redis-->>Nginx: Target and counter
    Nginx->>Nginx: Cache target and increment pending opens
    Nginx-->>Client: 302 Redirect
  end

  opt Redis miss or outage
    Nginx->>Bun: Resolve short code
    Bun->>Postgres: Query link
    Postgres-->>Bun: Link or not found
    Bun->>Redis: Repair cache and increment opens if available
    Bun-->>Client: 302 Redirect or 404
  end

  opt Every second
    Nginx-)Redis: INCRBY pending cached opens
  end

  opt Sync counters to Postgres every 1 minute
    Bun->>Redis: SCAN opens:* and MGET snapshots
    Redis-->>Bun: Cumulative opens per code
    Bun->>Postgres: SET opens = GREATEST(opens, snapshot)
    Postgres-->>Bun: OK
  end
```

### Write path

```mermaid
sequenceDiagram
  Actor User
  participant Client
  participant Nginx
  participant Redis
  participant Bun
  participant PostgresDB

  User->>Client: Enters target URL
  Client->>Nginx: POST /api/links { targetUrl }
  Nginx->>Bun: POST /links { targetUrl }
  Bun->>Bun: Validate target URL

  alt Valid target URL
    Bun->>Bun: Generate short code abc
    Bun->>PostgresDB: INSERT link abc -> target URL
    PostgresDB-->>Bun: Created link
    Bun->>Redis: Populate target and counter atomically
    Bun-->>Nginx: 201 Created /abc
    Nginx-->>Client: 201 Created /abc
    Client-->>User: Shows short link
  else Invalid target URL
    Bun-->>Nginx: 400 Bad Request
    Nginx-->>Client: 400 Bad Request
    Client-->>User: Shows validation error
  end
```

### Delete path

```mermaid
sequenceDiagram
  actor Operator
  participant CLI
  participant Redis
  participant Postgres
  participant OpenResty

  Operator->>CLI: link:delete abc1234
  CLI->>Postgres: DELETE link by code
  CLI->>Redis: DEL url and opens keys
  CLI-->>Operator: Deleted or already absent

  Operator->>CLI: link:soft-delete abc1234
  CLI->>Redis: GET current opens count
  CLI->>Postgres: Set is_deleted and retain latest opens
  CLI->>Redis: DEL url and opens keys
  CLI-->>Operator: Soft-deleted

  Operator->>CLI: cache:clear abc1234
  CLI->>Redis: DEL url and opens keys
  CLI-->>Operator: Cache cleared

  Note over OpenResty: Hot targets expire within 60 seconds
```

### Testing

Run `bun install --frozen-lockfile` and `bun run test` for the workspace tests.
CI also runs `bash scripts/smoke.sh` against a disposable Compose stack.
The smoke test stops and restarts Redis to exercise fallback and recovery.

## Deployment

The [AWS deployment guide](docs/deployment.md) covers the Stockholm demo.
CloudFront serves the React app from S3 and routes API calls and short links
to OpenResty on EC2. Run `bash deploy/aws.sh check` to review the resources
and `bash deploy/aws.sh deploy` to release from your terminal.

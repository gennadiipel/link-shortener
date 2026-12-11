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

Fastify runs on Bun and serves the management API and short-link redirects.

### Local development

Run `bun run env:setup` once, then start Postgres and Redis with
`bun run infra:dev:up`. Apply migrations with `bun run db:migrate` and start
both app watchers with `bun run dev`. The React app runs at
`http://localhost:3000/`, Fastify at `http://localhost:8080/api/hello`, and
short links at `http://localhost:8080/{code}`.

Use `bun run infra:up` for a containerized API on the same origin. Run
`bun run dev:client` separately for the frontend. Stop Compose services with
`bun run infra:down`. See [environment configuration](docs/environment.md)
for updating an existing `.env.dev`.

### Read-path load test

The k6 scenario creates and warms short links, then measures each `302`
response without following its destination. After installing [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/),
use the commands below to start the containerized API and run the smoke test.

```sh
bun run infra:up
bun run db:migrate
bun run load:read:smoke
```

`bun run load:read` defaults to 100 requests per second for 30 seconds with one
warmed link. The command below exercises one link at 5,000 RPS. Repeat with
`READ_PATH_LINK_COUNT=1000` to exercise a wider set.

```sh
READ_PATH_RATE=5000 READ_PATH_PRE_ALLOCATED_VUS=500 READ_PATH_MAX_VUS=500 \
READ_PATH_P50_MS=1 READ_PATH_P95_MS=5 bun run load:read
```

The script reports p50, p95, and p99 and checks for failed redirects and
dropped iterations. Use the same script and workload against the OpenResty
baseline at `53a1959`. For its direct Bun API, publish port `8000` and
set `BASE_URL` to that origin, `READ_PATH_CREATE_PATH=/links`, and
`READ_PATH_REDIRECT_PATH='/links/{code}/redirect'`. Local results measure
relative performance. The 50,000 RPS goal requires a separate capacity test.

### Data storage

New links are written to Postgres first, then cached as `url:{code}` and
`opens:{code}` in Redis. A warm redirect gets the target and increments its
counter atomically in one Redis command. For a cache miss, Bun resolves the
link from Postgres and repairs Redis when available. Repair seeds missing
counters from Postgres and preserves existing counts. Deleting a link clears
the target and counter and briefly marks the code to prevent an in-flight
repair from restoring it.

Every minute the API scans cumulative Redis counters and raises Postgres
counts to the latest snapshot. A failed update retries on the next pass.
Analytics are eventually consistent and best effort. A Redis outage can lose
increments that have yet to reach Postgres, while durable links can still
resolve.

## Workspace packages

Internal code is scoped under `@lapinamk-ls/*`. `@lapinamk-ls/domain` contains
link business rules and repository ports, `@lapinamk-ls/database` contains
Kysely/Postgres persistence and migrations, `@lapinamk-ls/cache` owns Redis
key operations, and `@lapinamk-ls/cli` contains operational commands. Create a
link locally after starting infrastructure with:

```sh
bun run db:migrate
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
and clears Redis. Later requests to deleted links return `404`. `cache:clear`
removes the target and counter, which the API can rebuild from Postgres. Redis
failures make delete commands fail so they can be retried.

`POST /api/links` accepts `{ "targetUrl": "https://example.com" }` and returns
the new public short URL plus a manager code. Store the manager code when it is
returned: the client saves the result in session storage and opens
`/dashboard/<short-code>?secretCode=<private-edit-code>`. Both manage-link
forms open this same route.

`GET /api/links/<short-code>/dashboard?secretCode=<private-edit-code>` checks the credentials
against a Postgres link and returns `{ shortUrl, targetUrl, opens, isDeleted }`.
Soft-deleted links retain an authenticated, read-only dashboard with copy actions
and navigation to other links.
The opens count is a decimal string containing the latest persisted snapshot.
This request does not count as a link open or access Redis. Invalid credentials
and missing links return the same `404`; dashboard navigation then returns to
the home page. Responses use `Cache-Control: no-store` and do not include the
private edit code. Service failures leave a retryable dashboard error.

`DELETE /api/links/<short-code>?secretCode=<private-edit-code>` soft-deletes the
link after checking the same credentials. The browser asks for confirmation,
then refreshes the dashboard in place. The API preserves the greater persisted
or cached click count and clears both Redis keys. A failed count read stops
before deletion; failed cache cleanup can be retried with the same credentials,
including after the row has been marked deleted. Successful deletion returns
`204`. Later requests to the short link return `404`. Rows and their dashboard
credentials remain stored.

## Architecture diagrams

### Read path

```mermaid
sequenceDiagram
  actor User
  participant Bun
  participant Redis
  participant Postgres

  User->>Bun: GET /abc1234
  Bun->>Redis: Look up target and count atomically
  alt Redis hit
    Redis-->>Bun: Target URL
    Bun-->>User: 302 Redirect
  else Redis miss or outage
    Bun->>Postgres: Look up active link
    Postgres-->>Bun: Link or not found
    opt Link found after a Redis miss
      Bun->>Redis: Repair and count unless invalidated
    end
    Bun-->>User: 302 Redirect or 404
  end

  opt Every minute
    Bun->>Redis: SCAN opens:* and MGET snapshots
    Redis-->>Bun: Cumulative opens per code
    Bun->>Postgres: SET opens = GREATEST(opens, snapshot)
  end
```

### Write path

```mermaid
sequenceDiagram
  actor User
  participant Client
  participant Bun
  participant Postgres
  participant Redis

  User->>Client: Enters target URL
  Client->>Bun: POST /api/links { targetUrl }
  Bun->>Bun: Validate target URL
  alt Valid target URL
    Bun->>Postgres: Insert link and manager credentials
    Postgres-->>Bun: Created link
    Bun->>Redis: Populate target and opens count
    Bun-->>Client: 201 Created
    Client-->>User: Shows short link
  else Invalid target URL
    Bun-->>Client: 400 Bad Request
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

  Operator->>CLI: link:delete abc1234
  CLI->>Postgres: DELETE link by code
  CLI->>Redis: Purge link and mark deletion
  CLI-->>Operator: Deleted or already absent

  Operator->>CLI: link:soft-delete abc1234
  CLI->>Redis: GET current opens count
  CLI->>Postgres: Set is_deleted and retain latest opens
  CLI->>Redis: Purge link and mark deletion
  CLI-->>Operator: Soft-deleted

  Operator->>CLI: cache:clear abc1234
  CLI->>Redis: DEL url and opens keys
  CLI-->>Operator: Cache cleared
```

### Testing

Code will be covered with unit & E2E tests. Load testing will be done using k6 (https://k6.io/).

## Deployment

A full CI/CD will be configured and an app will be deployed to AWS every time a commit goes to the master branch.

### Frontend

A client app will be built, deployed and served in S3.

### API, DB & Cache

The rest of the application will be deployed in EC2 in Docker containers.

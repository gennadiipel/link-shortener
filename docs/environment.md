# Environment configuration

## Local development

Run `bun run env:setup` once after cloning. It copies the safe values in
`.env.example` to the ignored `.env.dev` file and creates app-level `.env`
symlinks. Edit `.env.dev` for local overrides; never commit it.

These commands start the data services and run both app watchers on the host.

```sh
bun run infra:dev:up
bun run db:migrate
bun run dev
```

The frontend is available at `http://localhost:3000/`. Bun serves
`http://localhost:8080/api/hello` and `http://localhost:8080/<short-code>`.
To run the API in Compose, use `bun run infra:up` instead of starting the
host API and run `bun run dev:client` for Vite. Stop the Compose services with
`bun run infra:down`.

Use the following values in an existing `.env.dev` to match the direct API setup.

```dotenv
API_PORT=8080
CLIENT_ORIGIN=http://localhost:3000
PUBLIC_BASE_URL=http://localhost:8080
VITE_API_URL=http://localhost:8080/api
VITE_APP_BASE_PATH=/
```

## Database and operational CLI

Apply pending database migrations before running database-backed commands:

```sh
bun run db:migrate
bun run cli link:create https://example.com
bun run cli link:delete abc1234
bun run cli link:soft-delete abc1234
bun run cli cache:clear abc1234
```

The CLI is an extensible home for operational commands. The link creation
command writes to Postgres and Redis. The HTTP API also creates links with
`POST /api/links`; the API syncs Redis open counts to Postgres every minute.

`PUBLIC_BASE_URL` is the public short-link origin used by the create-link API.
The local value is `http://localhost:8080`. `bun run env:setup` preserves
existing environment files.

## Production

Never commit `.env.prod`, credentials, or private keys. A future deployment
workflow will read GitHub Actions Secrets and write `.env.prod` on the server
with restrictive permissions. Required secret names are `DATABASE_URL` and
`REDIS_URL`; use `POSTGRES_PASSWORD` too when Postgres is managed by Compose.

`APP_ENV=production`, `API_PORT`, `CLIENT_ORIGIN`, `PUBLIC_BASE_URL`, `VITE_API_URL`, and
`VITE_APP_BASE_PATH` are required deployment configuration. Both `VITE_`
values are embedded in browser code and must never contain secrets.

The pull-request CI workflow creates a local `.env.dev` from the committed
template. It never reads production secrets.

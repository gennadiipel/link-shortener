# Local development

Run all commands from the repository root.

## Full Docker stack

Run `docker compose up --build --wait`. Postgres and
Redis keep their named volumes. The API applies migrations before listening.
Vite serves the client with hot reload at `http://localhost:3000`.
OpenResty serves short links and `/api` at `http://localhost:8080`.
Run `docker compose down` to stop the stack. When switching from the old stack,
stop it first to release port 8080. If its Postgres volume uses custom credentials,
carry the same `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` into the
root `.env` before starting the new stack.

Compose supplies local defaults. For overrides, copy `.env.example` to a root
`.env`. Legacy `.env.dev` and app-level symlinks are unnecessary. Run commands
inside the API container, for example `docker compose exec api bun src/cli.ts
link:create https://example.com`.

## Host hot reload with Docker infrastructure

On macOS with Docker Desktop, stop the full stack with `docker compose down`
before switching. The two modes share ports and named volumes.

```sh
bun install --frozen-lockfile
bun run infra:up
```

In one terminal, run `bun run dev:api` to apply migrations and start Bun in
watch mode. In a second terminal, run `bun run dev:client` to start Vite with
hot reload. OpenResty forwards API requests to Bun after it starts. Open
`http://localhost:3000` for the frontend. The API and short links still use
`http://localhost:8080`.

The host processes load defaults from `config/local.env`. Create
`config/.env.local` with just the values you want to override. If Postgres
uses custom credentials from the root `.env`, set the matching `DATABASE_URL`
there. If you already use `.env.host`, move your overrides to
`config/.env.local`.

To stop host mode, press Ctrl+C in both dev server terminals, then run
`bun run infra:down`. Both stop commands keep the named volumes.

# Frontend build and origins

The [AWS deployment script](deployment.md) uses the selected CloudFront
hostname for both the frontend and the API. The build settings below also
support deployments with separate origins.

| Setting | Local | Production example |
| --- | --- | --- |
| CLIENT_ORIGIN (allowed browser origin) | http://localhost:3000 | https://app.example.com |
| PUBLIC_BASE_URL (issued short links) | http://localhost:8080 | https://go.example.com |
| VITE_API_URL (browser API base) | http://localhost:8080/api | https://go.example.com/api |

Copy `.env.production.example` to `.env.production`, set the actual origins,
and build the client from the repository root.

```sh
bun --env-file=.env.production run build
```

The static files are in `apps/client/dist/client`. Serve frontend routes,
including dashboard deep links, with the generated `_shell.html` at the
frontend origin. Supply `CLIENT_ORIGIN` and `PUBLIC_BASE_URL` to the backend
at runtime. Build the client again when `VITE_API_URL` changes. Only public
values belong in Vite configuration.

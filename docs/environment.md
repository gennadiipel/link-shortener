# Local development

Run `docker compose up --build --wait` from the repository root. Postgres and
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

# Frontend build and origins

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

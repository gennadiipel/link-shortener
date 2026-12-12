# Lapin AMK Link Shortener

An account-free web app for creating short links, viewing click counts, and
managing links with a private code. The performance goal is a warm redirect
median below 1 ms at 50,000 requests per second (RPS).

## Stack

- The **frontend** uses React, TanStack Start, Vite, and Tailwind CSS.
- The **backend** uses TypeScript on Bun with Fastify, OpenResty and Lua for
  redirects, Redis for caching, and PostgreSQL for persistence.
- The **infrastructure** uses Docker Compose locally. On AWS, CloudFront serves
  the React app from S3 and routes API calls and short links to EC2.

See the [project structure and request flows](docs/architecture.md).

## Run locally

From the repository root, start the full stack with Docker Compose.

```sh
docker compose up --build --wait
```

Open the app at `http://localhost:3000`. The API and short links are on
`http://localhost:8080`. Stop the stack with `docker compose down`.

To run the API and frontend on your machine with hot reload, start the
infrastructure containers first.

```sh
bun install --frozen-lockfile
bun run infra:up
```

Run `bun run dev:api` and `bun run dev:client` in separate terminals. See
[local setup and configuration](docs/environment.md) for shutdown and overrides.

## Test

Run the checks from the repository root after installing the Bun dependencies.

```sh
bun run lint
bun run check
bun run test
```

See [local test commands](docs/environment.md#tests-and-benchmarks) for the
Compose smoke test and load testing options.

## Benchmarks

Local 30-second tests against one warmed redirect. Each result shows achieved
RPS and median latency (p50).

| Target RPS | Mac terminal | Inside Docker |
| ---: | ---: | ---: |
| 5,000 | 5,000 RPS · 220 µs | ≈5,000 RPS · 129 µs |
| 10,000 | 10,000 RPS · 284 µs | 9,997 RPS · 167 µs |
| 50,000 | 42,011 RPS · 4.50 ms | 49,873 RPS · 173 µs |

The 50k Docker run missed the full target with 3,823 dropped requests. Run this
command from the repository root with the local stack running.

```sh
docker compose run --rm --build --no-deps load 50k
```

## Deploy

Use the [AWS deployment guide](docs/deployment.md) for prerequisites and setup.

```sh
bash deploy/aws.sh check
bash deploy/aws.sh deploy
bash deploy/aws.sh status
```

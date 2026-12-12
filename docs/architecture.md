# Project structure and request flows

## Repository layout

| Path | Responsibility |
| --- | --- |
| [`apps/client`](../apps/client) | React pages for creating and managing links |
| [`apps/api`](../apps/api) | Fastify routes, startup, and analytics sync |
| [`packages/domain`](../packages/domain) | Link rules and persistence interfaces |
| [`packages/database`](../packages/database) | PostgreSQL repository and migrations |
| [`packages/cache`](../packages/cache) | Redis keys, counters, and cache operations |
| [`packages/cli`](../packages/cli) | Link maintenance commands |
| [`nginx`](../nginx) | OpenResty routing and Lua redirect cache |
| [`deploy`](../deploy) | AWS infrastructure and release scripts |
| [`load`](../load), [`scripts/smoke.sh`](../scripts/smoke.sh) | Load and integration checks |

CloudFront routes frontend requests to S3 and sends API and short-link requests
to OpenResty on EC2 through a private VPC origin.

## API

| Method and path | Behavior |
| --- | --- |
| `GET /api/hello` | Health check |
| `POST /api/links` | Accepts `targetUrl` and returns `shortUrl` and `secretCode` with status `201` |
| `GET /api/links/:code/dashboard` | Returns `shortUrl`, `targetUrl`, `opens`, and `isDeleted` |
| `GET /api/links/:code/redirect` | Resolves and counts a link through Bun. Returns `302` or a JSON `404` |
| `DELETE /api/links/:code` | Soft-deletes the link and returns `204` |

Dashboard reads and deletes require `?secretCode=<private-code>`. A missing
link and invalid credentials both return `404`. Dashboard reads use the last
persisted click count as a decimal string.

## Create a link

```mermaid
sequenceDiagram
  participant Browser
  participant Proxy as OpenResty
  participant API as Bun / Fastify
  participant DB as PostgreSQL
  participant Cache as Redis

  Browser->>Proxy: POST /api/links with targetUrl
  Proxy->>API: Create link
  API->>API: Validate destination
  alt Valid destination
    API->>DB: Store link with generated codes
    API->>Cache: Populate redirect and counter
    API-->>Proxy: 201 with shortUrl and secretCode
    Proxy-->>Browser: 201 with shortUrl and secretCode
    Browser->>Browser: Open the dashboard
  else Invalid destination
    API-->>Proxy: 400 Bad Request
    Proxy-->>Browser: 400 Bad Request
  end
```

## Resolve a short link

```mermaid
sequenceDiagram
  participant Browser
  participant Proxy as OpenResty / Lua
  participant Cache as Redis
  participant API as Bun / Fastify
  participant DB as PostgreSQL

  Browser->>Proxy: GET /abc1234
  alt Shared-memory hit
    Proxy->>Proxy: Count the open
    Proxy-->>Browser: 302 to destination
  else Shared-memory miss
    Proxy->>Cache: Read target and counter
    alt Redis hit
      Proxy->>Proxy: Cache the target and count the open
      Proxy-->>Browser: 302 to destination
    else Redis miss or error
      Proxy->>API: Resolve short code
      API->>DB: Read link
      alt Active link
        API->>Cache: Repair cache and count when available
        API-->>Proxy: 302 to destination
        Proxy-->>Browser: 302 to destination
      else Missing or deleted
        API-->>Proxy: 404
        Proxy-->>Browser: 302 to frontend /404
      end
    end
  end
```

OpenResty flushes shared-memory counts to Redis about once a second. Bun syncs
Redis totals to PostgreSQL about once a minute. Dashboard counts are eventually
consistent, and a crash can lose opens that haven't been persisted.

## Delete a link

```mermaid
sequenceDiagram
  participant Browser
  participant Proxy as OpenResty
  participant API as Bun / Fastify
  participant DB as PostgreSQL
  participant Cache as Redis

  Browser->>Proxy: DELETE /api/links/abc1234 with secretCode
  Proxy->>API: Delete link
  API->>DB: Verify the private code
  API->>Cache: Read cached opens
  API->>DB: Mark deleted and keep the greater count
  API->>Cache: Remove redirect and counter keys
  API-->>Proxy: 204 No Content
  Proxy-->>Browser: 204 No Content
  Browser->>Browser: Refresh the read-only dashboard
```

A warm OpenResty entry can serve redirects for up to 60 seconds after deletion.
Once it expires, the public short link goes to the frontend's `/404` page.

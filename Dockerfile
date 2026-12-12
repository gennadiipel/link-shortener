FROM oven/bun:1.4.4 AS dependencies
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/client/package.json apps/client/package.json
COPY packages/cache/package.json packages/cache/package.json
COPY packages/cli/package.json packages/cli/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/domain/package.json packages/domain/package.json
RUN bun install --frozen-lockfile

FROM dependencies AS production
COPY apps/api/src apps/api/src
COPY packages packages
WORKDIR /app/apps/api
USER bun
CMD ["bun", "src/server.ts"]

FROM dependencies AS development
COPY apps apps
COPY packages packages

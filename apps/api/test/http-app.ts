import { afterAll } from "bun:test";
import { createHttpApp } from "../src/http/app";
import type { HttpDependencies } from "../src/http/types";

export function createTestApp(dependencies: HttpDependencies) {
  const app = createHttpApp(
    {
      API_PORT: 8000,
      APP_ENV: "development",
      CLIENT_ORIGIN: "http://localhost:3000",
      DATABASE_URL: "postgresql://localhost/test",
      PUBLIC_BASE_URL: "http://localhost:8080",
      REDIS_URL: "redis://localhost:6379",
    },
    dependencies,
  );
  afterAll(() => app.close());
  return app;
}

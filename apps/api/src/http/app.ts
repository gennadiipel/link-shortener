import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";
import type { ApiConfig } from "../config/env";
import { registerHealthRoute } from "./routes/health";
import { registerCreateLinkRoute } from "./routes/links/create";
import { registerLinkDashboardRoute } from "./routes/links/dashboard";
import { registerDeleteLinkRoute } from "./routes/links/delete";
import { registerResolveLinkRoute } from "./routes/links/resolve";
import type { HttpDependencies } from "./types";

export function createHttpApp(
  config: ApiConfig,
  dependencies: HttpDependencies,
) {
  const app = Fastify({
    logger: {
      level: "warn",
      serializers: {
        req: (request) => ({
          method: request.method,
          url: request.url?.split("?", 1)[0],
        }),
      },
    },
  });

  app.register(cors, {
    origin: config.CLIENT_ORIGIN,
    methods: ["GET", "HEAD", "POST", "DELETE"],
  });
  function registerApiRoutes(router: FastifyInstance) {
    registerHealthRoute(router);
    registerCreateLinkRoute(router, config, dependencies);
    registerLinkDashboardRoute(router, config, dependencies);
    registerDeleteLinkRoute(router, dependencies);
    registerResolveLinkRoute(router, dependencies, "/links/:code/redirect");
  }

  registerApiRoutes(app);
  app.register(async (router) => registerApiRoutes(router), { prefix: "/api" });
  registerResolveLinkRoute(app, dependencies, "/:code");

  return app;
}

import { isLinkCode, resolveLink } from "@lapinamk-ls/domain";
import type { FastifyInstance } from "fastify";
import type { HttpDependencies } from "../../types";

const cacheControlHeader = "no-store";

export function registerResolveLinkRoute(
  app: FastifyInstance,
  dependencies: HttpDependencies,
  path: string,
): void {
  app.get<{ Params: { code: string } }>(path, async (request, reply) => {
    reply.header("cache-control", cacheControlHeader);
    const { code } = request.params;
    if (!isLinkCode(code)) {
      return reply.code(404).send({ message: "Link not found." });
    }
    const result = await resolveLink(code, dependencies);

    if (!result.targetUrl) {
      return reply.code(404).send({ message: "Link not found." });
    }

    if (!result.cacheUpdated) {
      request.log.warn(
        { code },
        "Link resolved from Postgres without updating Redis.",
      );
    }

    return reply.redirect(result.targetUrl, 302);
  });
}

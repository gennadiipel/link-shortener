import { createRedisClient, RedisLinkCache } from "@lapinamk-ls/cache";
import { createDatabase, KyselyLinkRepository } from "@lapinamk-ls/database";
import type { CliOptions } from "../types";

export async function softDeleteLink(
  code: string,
  options: CliOptions,
): Promise<void> {
  const database = createDatabase(options.databaseUrl);
  const redisClient = createRedisClient(options.redisUrl);
  const linkCache = new RedisLinkCache(redisClient);

  try {
    let cachedOpens: bigint | undefined;
    let countReadFailed = false;

    try {
      cachedOpens = await linkCache.getOpens(code);
    } catch {
      countReadFailed = true;
    }

    const deleted = await new KyselyLinkRepository(database).softDelete(
      code,
      cachedOpens,
    );
    await linkCache.invalidateDeletedLink(code);

    if (countReadFailed) {
      throw new Error(
        `Link ${code} was soft-deleted, but its Redis open count could not be read.`,
      );
    }

    console.log(
      deleted
        ? `Soft-deleted link ${code}.`
        : `Link ${code} was absent; cache cleared.`,
    );
  } finally {
    await database.destroy();
    redisClient.close();
  }
}

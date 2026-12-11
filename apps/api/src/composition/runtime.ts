import {
  createRedisClient,
  RedisLinkCache,
  RedisOpenCountReader,
} from "@lapinamk-ls/cache";
import {
  createDatabase,
  KyselyLinkRepository,
  KyselyOpenCountRepository,
} from "@lapinamk-ls/database";
import type { ApiConfig } from "../config/env";
import { createHttpApp } from "../http/app";
import { startOpenCountFlush } from "./open-count-flush";

export function createRuntime(config: ApiConfig) {
  const database = createDatabase(config.DATABASE_URL);
  const redisClient = createRedisClient(config.REDIS_URL, {
    autoReconnect: false,
    enableOfflineQueue: false,
    connectionTimeout: 250,
  });
  const app = createHttpApp(config, {
    linkCache: new RedisLinkCache(redisClient),
    linkRepository: new KyselyLinkRepository(database),
  });
  // Retry independently of requests, including when Redis starts after the API.
  let connecting = false;
  async function connectRedis() {
    if (connecting || redisClient.connected) return;
    connecting = true;
    try {
      await redisClient.connect();
    } catch (error) {
      app.log.warn({ err: error }, "Redis unavailable");
    } finally {
      connecting = false;
    }
  }
  void connectRedis();
  const reconnect = setInterval(connectRedis, 1_000);
  const stopOpenCountFlush = startOpenCountFlush(
    new RedisOpenCountReader(redisClient),
    new KyselyOpenCountRepository(database),
    (error) => app.log.error({ err: error }, "Open-count flush failed"),
  );

  app.addHook("onClose", async () => {
    clearInterval(reconnect);
    try {
      await stopOpenCountFlush();
    } finally {
      try {
        await database.destroy();
      } finally {
        redisClient.close();
      }
    }
  });

  return app;
}

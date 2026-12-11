import { describe, expect, test } from "bun:test";
import { type Link, resolveLink } from "@lapinamk-ls/domain";
import {
  clearLinkCache,
  createRedisClient,
  RedisLinkCache,
} from "../src/redis-link-cache";

const targetUrl = "https://example.com/";
const testRedisUrl = process.env.TEST_REDIS_URL;

describe("RedisLinkCache", () => {
  test("reads exact cached counts", async () => {
    let value: string | null = "9007199254740993";
    const cache = new RedisLinkCache({
      get: async () => value,
      send: async () => undefined,
    });
    expect(await cache.getOpens("abc1234")).toBe(9007199254740993n);
    value = null;
    expect(await cache.getOpens("abc1234")).toBeUndefined();
    value = "not a count";
    await expect(cache.getOpens("abc1234")).rejects.toThrow();
  });

  test("clears both Redis keys for a short code", async () => {
    const calls: string[][] = [];
    await clearLinkCache(
      {
        del: async (...keys) => {
          calls.push(keys.map(String));
          return keys.length;
        },
      },
      "abc1234",
    );
    expect(calls).toEqual([["url:abc1234", "opens:abc1234"]]);
  });

  test("resolves and counts a hit with one Redis command", async () => {
    const calls: string[][] = [];
    const cache = new RedisLinkCache({
      get: async () => null,
      send: async (command, [_script, ...args]) => {
        calls.push([command, ...args]);
        return targetUrl;
      },
    });
    expect(await cache.findTargetAndCount("abc1234")).toEqual({ targetUrl });
    expect(calls).toEqual([["EVAL", "2", "url:abc1234", "opens:abc1234"]]);
  });

  test.skipIf(!testRedisUrl)(
    "counts concurrent hits, repairs missing counters, and blocks an in-flight refill after deletion",
    async () => {
      const client = createRedisClient(testRedisUrl as string);
      const cache = new RedisLinkCache(client);
      const code = crypto.randomUUID().slice(0, 7);
      const link: Link = {
        code,
        createdAt: new Date(),
        managerCode: "ABCDEFGHJKMNPQRS",
        opens: 0n,
        isDeleted: false,
        targetUrl,
      };
      const targetKey = `url:${code}`;
      const countKey = `opens:${code}`;
      const deletionKey = `deleted:${code}`;

      try {
        await cache.set(link);
        const hits = await Promise.all(
          Array.from({ length: 64 }, () => cache.findTargetAndCount(code)),
        );
        expect(hits).toEqual(Array.from({ length: 64 }, () => ({ targetUrl })));
        expect(await cache.getOpens(code)).toBe(64n);

        await client.del(countKey);
        const missed = await cache.findTargetAndCount(code);
        if (!("missedAt" in missed)) throw new Error("Expected a cache miss");
        link.opens = 9007199254740993n;
        expect(await cache.repairAndCount(link, missed.missedAt - 60)).toBe(
          false,
        );
        expect(await cache.repairAndCount(link, missed.missedAt)).toBe(true);
        expect(await cache.getOpens(code)).toBe(9007199254740994n);

        await client.del(targetKey);
        const databaseRead = Promise.withResolvers<void>();
        const releaseSnapshot = Promise.withResolvers<Link>();
        const pending = resolveLink(code, {
          linkCache: cache,
          linkRepository: {
            create: async () => undefined,
            findByCode: async () => {
              databaseRead.resolve();
              return releaseSnapshot.promise;
            },
            softDelete: async () => true,
          },
        });
        await Promise.race([databaseRead.promise, pending]);
        try {
          await cache.invalidateDeletedLink(code);
          await clearLinkCache(client, code);
        } finally {
          releaseSnapshot.resolve(link);
        }
        expect(await pending).toEqual({
          source: "database",
          targetUrl,
          cacheUpdated: false,
        });
        expect(await client.get(targetKey)).toBeNull();
        expect(await client.get(countKey)).toBeNull();
        expect(await client.get(deletionKey)).toBe("1");
      } finally {
        try {
          await client.del(targetKey, countKey, deletionKey);
        } finally {
          client.close();
        }
      }
    },
  );
});

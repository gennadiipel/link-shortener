import { describe, expect, test } from "bun:test";
import { clearLinkCache, RedisLinkCache } from "../src/redis-link-cache";

describe("RedisLinkCache", () => {
  test("reads exact cached counts", async () => {
    let value: string | null = "9007199254740993";
    const cache = new RedisLinkCache({
      get: async () => value,
      send: async () => 1,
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

  test("bounds a stalled redirect cache repair", async () => {
    const cache = new RedisLinkCache({
      get: async () => null,
      send: () => new Promise(() => {}),
    });
    await expect(
      cache.repairAndCount(
        {
          code: "abc1234",
          targetUrl: "https://example.com/",
          opens: 0n,
          isDeleted: false,
          managerCode: "secret",
          createdAt: new Date(),
        },
        Date.now(),
      ),
    ).rejects.toThrow("timed out");
  });
});

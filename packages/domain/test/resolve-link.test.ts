import { describe, expect, test } from "bun:test";
import type { Link, LinkCache, LinkRepository } from "../src/link";
import { resolveLink } from "../src/resolve-link";

const link: Link = {
  code: "abc1234",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  managerCode: "ABCDEFGHJKMNPQRS",
  opens: 0n,
  isDeleted: false,
  targetUrl: "https://example.com/",
};

function repositoryWith(foundLink: Link | undefined): LinkRepository {
  return {
    softDelete: async () => false,
    create: async () => undefined,
    findByCode: async () => foundLink,
  };
}

function cacheWith(overrides: Partial<LinkCache> = {}): LinkCache {
  return {
    getOpens: async () => undefined,
    invalidateDeletedLink: async () => {},
    findTargetAndCount: async () => ({ missedAt: 1 }),
    repairAndCount: async () => true,
    set: async () => {},
    ...overrides,
  };
}

describe("resolveLink", () => {
  test("never repairs or redirects a deleted database row", async () => {
    const result = await resolveLink(link.code, {
      linkRepository: repositoryWith({ ...link, isDeleted: true }),
      linkCache: cacheWith({
        repairAndCount: async () => {
          throw new Error("Deleted targets must not be cached");
        },
      }),
    });
    expect(result.source).toBe("not-found");
    expect(result.targetUrl).toBeUndefined();
  });
  test("returns a Redis hit without querying the database", async () => {
    let databaseQueried = false;
    const result = await resolveLink("abc1234", {
      linkCache: cacheWith({
        findTargetAndCount: async () => ({
          targetUrl: "https://cached.example/",
        }),
      }),
      linkRepository: {
        softDelete: async () => false,
        create: async () => undefined,
        findByCode: async () => {
          databaseQueried = true;
          return link;
        },
      },
    });

    expect(result).toEqual({
      cacheUpdated: true,
      source: "cache",
      targetUrl: "https://cached.example/",
    });
    expect(databaseQueried).toBe(false);
  });

  test("repairs the cache, increments opens, and returns a stored link", async () => {
    const calls: string[] = [];
    const result = await resolveLink("abc1234", {
      linkCache: cacheWith({
        repairAndCount: async (storedLink, missedAt) => {
          calls.push(`repairAndCount:${storedLink.code}:${missedAt}`);
          return true;
        },
      }),
      linkRepository: repositoryWith(link),
    });

    expect(result).toEqual({
      cacheUpdated: true,
      source: "database",
      targetUrl: link.targetUrl,
    });
    expect(calls).toEqual(["repairAndCount:abc1234:1"]);
  });

  test("returns no link without touching the cache", async () => {
    let cacheTouched = false;
    const result = await resolveLink("missing0", {
      linkCache: cacheWith({
        repairAndCount: async () => {
          cacheTouched = true;
          return true;
        },
      }),
      linkRepository: repositoryWith(undefined),
    });

    expect(result).toEqual({
      cacheUpdated: false,
      source: "not-found",
      targetUrl: undefined,
    });
    expect(cacheTouched).toBe(false);
  });

  test("returns a durable link when cache repair fails", async () => {
    const result = await resolveLink("abc1234", {
      linkCache: cacheWith({
        repairAndCount: async () => {
          throw new Error("Redis unavailable");
        },
      }),
      linkRepository: repositoryWith(link),
    });

    expect(result).toEqual({
      cacheUpdated: false,
      source: "database",
      targetUrl: link.targetUrl,
    });
  });

  test("skips cache repair after Redis lookup fails", async () => {
    let repairAttempted = false;
    const result = await resolveLink(link.code, {
      linkRepository: repositoryWith(link),
      linkCache: cacheWith({
        findTargetAndCount: async () => {
          throw new Error("Redis unavailable");
        },
        repairAndCount: async () => {
          repairAttempted = true;
          return true;
        },
      }),
    });
    expect(result).toEqual({
      cacheUpdated: false,
      source: "database",
      targetUrl: link.targetUrl,
    });
    expect(repairAttempted).toBe(false);
  });
});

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
    clear: async () => {},
    repairAndCount: async () => {},
    set: async () => {},
    ...overrides,
  };
}

describe("resolveLink", () => {
  test("repairs the cache, increments opens, and returns a stored link", async () => {
    const calls: string[] = [];
    const result = await resolveLink("abc1234", {
      linkCache: cacheWith({
        repairAndCount: async (storedLink) => {
          calls.push(`repair:${storedLink.code}`);
        },
      }),
      linkRepository: repositoryWith(link),
    });

    expect(result).toEqual({
      cacheUpdated: true,
      targetUrl: link.targetUrl,
    });
    expect(calls).toEqual(["repair:abc1234"]);
  });

  test.each([undefined, { ...link, isDeleted: true }])(
    "skips cache repair for an absent or deleted link",
    async (row) => {
      let cacheTouched = false;
      const result = await resolveLink(link.code, {
        linkCache: cacheWith({
          repairAndCount: async () => {
            cacheTouched = true;
          },
        }),
        linkRepository: repositoryWith(row),
      });
      expect(result).toEqual({ cacheUpdated: false, targetUrl: undefined });
      expect(cacheTouched).toBe(false);
    },
  );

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
      targetUrl: link.targetUrl,
    });
  });
});

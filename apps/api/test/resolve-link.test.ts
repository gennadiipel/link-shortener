import { describe, expect, test } from "bun:test";
import type { Link, LinkCache, LinkRepository } from "@lapinamk-ls/domain";
import { createTestApp } from "./http-app";

const storedLink: Link = {
  code: "abc1234",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  managerCode: "ABCDEFGHJKMNPQRS",
  opens: 0n,
  isDeleted: false,
  targetUrl: "https://example.com/",
};
let cacheFails = false;
let foundLink: Link | undefined = storedLink;
const repairedCodes: string[] = [];

const linkRepository: LinkRepository = {
  softDelete: async () => false,
  create: async () => undefined,
  findByCode: async () => foundLink,
};
const linkCache: LinkCache = {
  getOpens: async () => undefined,
  clear: async () => {},
  repairAndCount: async (link) => {
    if (cacheFails) {
      throw new Error("Redis unavailable");
    }
    repairedCodes.push(link.code);
  },
  set: async () => {},
};
const app = createTestApp({ linkCache, linkRepository });

describe("GET /links/:code/redirect", () => {
  test("repairs cache and redirects a stored link", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/links/abc1234/redirect",
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe("https://example.com/");
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(repairedCodes).toContain("abc1234");
  });

  test("returns 404 for an unknown code", async () => {
    foundLink = undefined;
    const response = await app.inject({
      method: "GET",
      url: "/links/missing0/redirect",
    });
    foundLink = storedLink;

    expect(response.statusCode).toBe(404);
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  test("redirects when Redis repair fails", async () => {
    cacheFails = true;
    const response = await app.inject({
      method: "GET",
      url: "/links/abc1234/redirect",
    });
    cacheFails = false;

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe("https://example.com/");
  });
});

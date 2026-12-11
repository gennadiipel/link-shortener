import { afterAll, describe, expect, test } from "bun:test";
import type { Link, LinkCache, LinkRepository } from "@lapinamk-ls/domain";
import { loadApiConfig } from "../src/config/env";
import { createHttpApp } from "../src/http/app";

const storedLink: Link = {
  code: "abc1234",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  managerCode: "ABCDEFGHJKMNPQRS",
  opens: 0n,
  isDeleted: false,
  targetUrl: "https://example.com/",
};
let lookupFails = false;
let repairFails = false;
let foundLink: Link | undefined = storedLink;
const repairedCodes: string[] = [];
const lookedUpCodes: string[] = [];

const linkRepository: LinkRepository = {
  softDelete: async () => false,
  create: async () => undefined,
  findByCode: async () => foundLink,
};
const linkCache: LinkCache = {
  getOpens: async () => undefined,
  invalidateDeletedLink: async () => {},
  findTargetAndCount: async (code) => {
    lookedUpCodes.push(code);
    if (lookupFails) {
      throw new Error("Redis unavailable");
    }
    return { missedAt: 1 };
  },
  repairAndCount: async (link) => {
    if (repairFails) {
      throw new Error("Redis unavailable");
    }
    repairedCodes.push(link.code);
    return true;
  },
  set: async () => {},
};
const app = createHttpApp(
  loadApiConfig({
    API_PORT: "8000",
    APP_ENV: "development",
    CLIENT_ORIGIN: "http://localhost:3000",
    DATABASE_URL:
      "postgresql://link_shortener:link_shortener@localhost:5432/link_shortener",
    PUBLIC_BASE_URL: "http://localhost:8080",
    REDIS_URL: "redis://localhost:6379",
  }),
  { linkCache, linkRepository },
);

afterAll(async () => {
  await app.close();
});

describe("GET /:code", () => {
  test("repairs cache and redirects a stored link", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/abc1234",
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
      url: "/missing",
    });
    foundLink = storedLink;

    expect(response.statusCode).toBe(404);
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  test("redirects when Redis repair fails", async () => {
    repairFails = true;
    const response = await app.inject({
      method: "GET",
      url: "/abc1234",
    });
    repairFails = false;

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe("https://example.com/");
  });

  test("redirects when Redis lookup fails", async () => {
    lookupFails = true;
    const response = await app.inject({ url: "/abc1234" });
    lookupFails = false;
    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe(storedLink.targetUrl);
  });

  test("rejects malformed codes before reading storage", async () => {
    const response = await app.inject({ url: "/ABC1234" });
    expect(response.statusCode).toBe(404);
    expect(lookedUpCodes).not.toContain("ABC1234");
  });

  test("supports HEAD and the existing direct redirect paths", async () => {
    const head = await app.inject({ method: "HEAD", url: "/abc1234" });
    expect(head.statusCode).toBe(302);
    expect(head.headers.location).toBe(storedLink.targetUrl);
    expect(head.body).toBe("");
    for (const prefix of ["", "/api"]) {
      const response = await app.inject({
        url: `${prefix}/links/abc1234/redirect`,
      });
      expect(response.statusCode).toBe(302);
    }
  });
});

import type { LinkCache, LinkRepository } from "./link";

export interface ResolveLinkDependencies {
  linkCache: LinkCache;
  linkRepository: LinkRepository;
}

export interface ResolveLinkResult {
  cacheUpdated: boolean;
  source: "cache" | "database" | "not-found";
  targetUrl: string | undefined;
}

export async function resolveLink(
  code: string,
  dependencies: ResolveLinkDependencies,
): Promise<ResolveLinkResult> {
  let missedAt: number | undefined;
  try {
    const cached = await dependencies.linkCache.findTargetAndCount(code);
    if ("targetUrl" in cached) {
      return {
        cacheUpdated: true,
        source: "cache",
        targetUrl: cached.targetUrl,
      };
    }
    missedAt = cached.missedAt;
  } catch {
    // Redis is a best-effort cache. Resolve the durable link below.
  }

  const link = await dependencies.linkRepository.findByCode(code);

  if (!link || link.isDeleted) {
    return { cacheUpdated: false, source: "not-found", targetUrl: undefined };
  }

  let cacheUpdated = false;
  if (missedAt !== undefined) {
    try {
      cacheUpdated = await dependencies.linkCache.repairAndCount(
        link,
        missedAt,
      );
    } catch {
      // The durable target can still be returned when a cache write fails.
    }
  }
  return { cacheUpdated, source: "database", targetUrl: link.targetUrl };
}

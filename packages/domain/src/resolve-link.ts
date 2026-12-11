import type { LinkCache, LinkRepository } from "./link";

export interface ResolveLinkDependencies {
  linkCache: LinkCache;
  linkRepository: LinkRepository;
}

export interface ResolveLinkResult {
  cacheUpdated: boolean;
  targetUrl: string | undefined;
}

export async function resolveLink(
  code: string,
  dependencies: ResolveLinkDependencies,
): Promise<ResolveLinkResult> {
  const lookupStartedAt = Date.now();
  const link = await dependencies.linkRepository.findByCode(code);

  if (!link || link.isDeleted) {
    return { cacheUpdated: false, targetUrl: undefined };
  }

  try {
    await dependencies.linkCache.repairAndCount(link, lookupStartedAt);

    return {
      cacheUpdated: true,
      targetUrl: link.targetUrl,
    };
  } catch {
    return {
      cacheUpdated: false,
      targetUrl: link.targetUrl,
    };
  }
}

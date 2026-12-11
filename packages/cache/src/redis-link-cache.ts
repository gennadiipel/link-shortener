import type { Link, LinkCache } from "@lapinamk-ls/domain";
import { RedisClient, type RedisOptions } from "bun";

const deletionMarkerSeconds = 60;

const findTargetAndCount = `
  local target = redis.call("GET", KEYS[1])
  if target and redis.call("EXISTS", KEYS[2]) == 1 then
    redis.call("INCR", KEYS[2])
    return target
  end
  return tonumber(redis.call("TIME")[1])
`;

const populateLink = `
  if redis.call("EXISTS", KEYS[3]) == 1 then
    return 0
  end
  local missedAt = tonumber(ARGV[3])
  if missedAt then
    local elapsed = tonumber(redis.call("TIME")[1]) - missedAt
    if elapsed < 0 or elapsed >= ${deletionMarkerSeconds} then
      return 0
    end
  end
  redis.call("SET", KEYS[2], ARGV[2], "NX")
  if missedAt then
    redis.call("INCR", KEYS[2])
  end
  redis.call("SET", KEYS[1], ARGV[1])
  return 1
`;

const invalidateDeletedLink = `
  redis.call("SET", KEYS[3], "1", "EX", ${deletionMarkerSeconds})
  return redis.call("DEL", KEYS[1], KEYS[2])
`;

export interface RedisClientLike {
  get(key: string): Promise<string | null>;
  send(command: string, args: string[]): Promise<unknown>;
}

export function createRedisClient(
  redisUrl: string,
  options?: RedisOptions,
): RedisClient {
  return new RedisClient(redisUrl, options);
}

export async function clearLinkCache(
  client: Pick<RedisClient, "del">,
  code: string,
): Promise<void> {
  await client.del(`url:${code}`, `opens:${code}`);
}

export class RedisLinkCache implements LinkCache {
  constructor(private readonly client: RedisClientLike) {}

  async getOpens(code: string): Promise<bigint | undefined> {
    const value = await this.client.get(`opens:${code}`);
    return value === null ? undefined : BigInt(value);
  }

  async invalidateDeletedLink(code: string): Promise<void> {
    await this.client.send("EVAL", [
      invalidateDeletedLink,
      "3",
      `url:${code}`,
      `opens:${code}`,
      `deleted:${code}`,
    ]);
  }

  async findTargetAndCount(
    code: string,
  ): Promise<{ targetUrl: string } | { missedAt: number }> {
    const result = await this.client.send("EVAL", [
      findTargetAndCount,
      "2",
      `url:${code}`,
      `opens:${code}`,
    ]);
    if (typeof result === "string") return { targetUrl: result };
    if (typeof result === "number") return { missedAt: result };
    throw new Error("Unexpected Redis redirect lookup result.");
  }

  async repairAndCount(link: Link, missedAt: number): Promise<boolean> {
    return this.populate(link, missedAt);
  }

  async set(link: Link): Promise<void> {
    if (!(await this.populate(link))) {
      throw new Error("Link cache was recently invalidated.");
    }
  }

  private async populate(link: Link, missedAt?: number): Promise<boolean> {
    // A repair expires before a deletion marker written after its lookup can expire.
    const result = await this.client.send("EVAL", [
      populateLink,
      "3",
      `url:${link.code}`,
      `opens:${link.code}`,
      `deleted:${link.code}`,
      link.targetUrl,
      link.opens.toString(),
      missedAt?.toString() ?? "",
    ]);
    return result === 1;
  }
}

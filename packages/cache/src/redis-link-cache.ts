import type { Link, LinkCache } from "@lapinamk-ls/domain";
import { RedisClient, type RedisOptions } from "bun";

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

  async clear(code: string): Promise<void> {
    await this.client.send("EVAL", [
      'redis.call("SET", KEYS[3], "1", "EX", 60); return redis.call("DEL", KEYS[1], KEYS[2])',
      "3",
      `url:${code}`,
      `opens:${code}`,
      `deleted:${code}`,
    ]);
  }

  async repairAndCount(link: Link, lookupStartedAt: number): Promise<void> {
    await this.populate(link, lookupStartedAt, true);
  }

  async set(link: Link): Promise<void> {
    await this.populate(link, link.createdAt.getTime(), false);
  }

  private async populate(
    link: Link,
    startedAt: number,
    countOpen: boolean,
  ): Promise<void> {
    // Deletion markers outlive eligible writes, including commands delayed by an outage.
    const write = this.client.send("EVAL", [
      populateScript,
      "3",
      `url:${link.code}`,
      `opens:${link.code}`,
      `deleted:${link.code}`,
      link.targetUrl,
      link.opens.toString(),
      String(startedAt),
      countOpen ? "1" : "0",
    ]);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        write,
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Redis cache write timed out")),
            250,
          );
        }),
      ]);
      if (result !== 1)
        throw new Error("Cache write expired or link was deleted");
    } finally {
      clearTimeout(timer);
    }
  }
}

const populateScript = `
  local now = redis.call("TIME")
  local age = now[1] * 1000 + now[2] / 1000 - tonumber(ARGV[3])
  if age < -1000 or age > 30000 or redis.call("EXISTS", KEYS[3]) == 1 then return 0 end
  redis.call("SET", KEYS[2], ARGV[2], "NX")
  if ARGV[4] == "1" then redis.call("INCR", KEYS[2]) end
  redis.call("SET", KEYS[1], ARGV[1])
  return 1
`;

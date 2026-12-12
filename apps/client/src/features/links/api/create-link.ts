import { normalizeManagerCode } from "@lapinamk-ls/domain";
import { z } from "zod";
import { en } from "../../../i18n/messages";
import { parseShortLinkCode } from "../dashboard-location";
import { linkUrl } from "./link-url";

const createdLinkSchema = z.object({
  shortUrl: z.url().refine((value) => !!parseShortLinkCode(value)),
  secretCode: z.string().refine((value) => !!normalizeManagerCode(value)),
});

export type CreatedLink = z.infer<typeof createdLinkSchema>;

export type CreateLinkFailure =
  | "unreachable"
  | "rejectedUrl"
  | "failed"
  | "invalidResponse";

export class CreateLinkError extends Error {
  constructor(readonly reason: CreateLinkFailure) {
    super(en.create[reason]);
    this.name = "CreateLinkError";
  }
}

export async function createShortLink(
  baseUrl: string,
  targetUrl: string,
  fetchRequest: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<CreatedLink> {
  let response: Response;
  try {
    response = await fetchRequest(linkUrl(baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUrl }),
    });
  } catch {
    throw new CreateLinkError("unreachable");
  }
  if (!response.ok) {
    throw new CreateLinkError(
      response.status === 400 ? "rejectedUrl" : "failed",
    );
  }
  try {
    return createdLinkSchema.parse(await response.json());
  } catch {
    throw new CreateLinkError("invalidResponse");
  }
}

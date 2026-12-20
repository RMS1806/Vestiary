import { createHash } from "crypto";

/**
 * Builds the prefix cache key for one step of a try-on chain: the person
 * photo plus the ordered garments applied so far. Identical prefixes
 * across different chats/candidates hash to the same key, so a shared
 * top+bottom combo is only ever rendered once.
 */
export function buildRenderStepCacheKey(personPhotoId: string, itemIdPrefix: string[]): string {
  const raw = `${personPhotoId}::${itemIdPrefix.join(">")}`;
  return createHash("sha256").update(raw).digest("hex");
}

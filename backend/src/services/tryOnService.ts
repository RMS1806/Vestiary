import { blobStorage } from "../integrations/blobStorage";
import { clothsyClient } from "../integrations/clothsyClient";
import { personPhotoRepository } from "../repositories/personPhotoRepository";
import { tryOnRenderStepRepository } from "../repositories/tryOnRenderStepRepository";
import { wardrobeItemRepository } from "../repositories/wardrobeItemRepository";
import { buildRenderStepCacheKey } from "../utils/cacheKey";

export interface RenderOutfitResult {
  resultUrl: string;
  creditsSpent: number;
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  const result: T[][] = [];
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) {
      result.push([items[i], ...tail]);
    }
  }
  return result;
}

export const tryOnService = {
  /**
   * Chooses which order to chain an outfit's garments in by checking every
   * permutation against the prefix cache and keeping whichever one reuses
   * the longest run of already-cached steps. Without this, swapping just
   * one garment for another can still cost credits for every step after
   * it in the chain, even though that garment itself didn't change — this
   * is what lets a single swapped item cost exactly one new credit,
   * whichever position it's in.
   */
  async pickBestOrder(personPhotoId: string, itemIds: string[]): Promise<string[]> {
    if (itemIds.length <= 1) return itemIds;

    let best = itemIds;
    let bestHitLength = 0;

    for (const candidate of permutations(itemIds)) {
      let hitLength = 0;
      for (let i = 0; i < candidate.length; i++) {
        const prefix = candidate.slice(0, i + 1);
        const cached = await tryOnRenderStepRepository.findByCacheKey(
          buildRenderStepCacheKey(personPhotoId, prefix)
        );
        if (!cached) break;
        hitLength = i + 1;
      }
      if (hitLength > bestHitLength) {
        bestHitLength = hitLength;
        best = candidate;
      }
    }

    return best;
  },

  /**
   * Renders a full outfit by chaining one Clothsy call per garment, checking
   * the prefix cache at every step so a combo (or a shared prefix across
   * candidates) is never rendered twice.
   */
  async renderOutfit(personPhotoId: string, orderedItemIds: string[]): Promise<RenderOutfitResult> {
    const personPhoto = await personPhotoRepository.findById(personPhotoId);
    if (!personPhoto) {
      throw new Error(`Person photo ${personPhotoId} not found`);
    }
    const items = await wardrobeItemRepository.findByIds(orderedItemIds);
    const itemsById = new Map(items.map((item) => [item.id, item]));

    let currentImageUrl = personPhoto.blobUrl;
    let creditsSpent = 0;

    for (let i = 0; i < orderedItemIds.length; i++) {
      const prefix = orderedItemIds.slice(0, i + 1);
      const cacheKey = buildRenderStepCacheKey(personPhotoId, prefix);

      const cached = await tryOnRenderStepRepository.findByCacheKey(cacheKey);
      if (cached) {
        currentImageUrl = cached.resultUrl;
        continue;
      }

      const item = itemsById.get(orderedItemIds[i]);
      if (!item) {
        throw new Error(`Wardrobe item ${orderedItemIds[i]} not found`);
      }

      let tryOn = await clothsyClient.createTryOnSync({
        personImageUrl: currentImageUrl,
        garmentImageUrl: item.blobUrl,
        title: item.title,
        consent: true,
      });

      // The sync endpoint can still return "pending" (202) if the render runs
      // past its ~45s hold; poll the async endpoint until it settles.
      const deadline = Date.now() + 60_000;
      while (tryOn.status === "pending" && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 2_500));
        tryOn = await clothsyClient.getTryOn(tryOn.id);
      }

      if (tryOn.status !== "success" || !tryOn.resultUrl) {
        const reason = tryOn.message ? `: ${tryOn.message}` : "";
        await wardrobeItemRepository.incrementFailureCount(item.id);
        throw new Error(`Clothsy try-on failed at step ${i + 1} (item ${item.id})${reason}`);
      }

      // Clothsy's resultUrl only lives 24h — re-host it so it survives.
      const persisted = await blobStorage.persistExternalImage(tryOn.resultUrl, "try-on-steps");
      // A concurrent request may have cached this same step first; the
      // upsert returns whichever row actually won, so defer to it.
      const step = await tryOnRenderStepRepository.create(cacheKey, persisted.url, 1);

      currentImageUrl = step.resultUrl;
      creditsSpent += 1;
    }

    return { resultUrl: currentImageUrl, creditsSpent };
  },
};

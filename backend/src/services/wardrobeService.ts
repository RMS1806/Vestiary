import { GarmentCategory } from "../types/enums";
import { blobStorage } from "../integrations/blobStorage";
import { llmClient, type GarmentDetection } from "../integrations/llmClient";
import { wardrobeItemRepository } from "../repositories/wardrobeItemRepository";
import { cropDetectedItem, processUploadedImage } from "../utils/imageProcessing";

function boxOverlap(a: GarmentDetection["box"], b: GarmentDetection["box"]): number {
  const [aY1, aX1, aY2, aX2] = a;
  const [bY1, bX1, bY2, bX2] = b;
  const interY = Math.max(0, Math.min(aY2, bY2) - Math.max(aY1, bY1));
  const interX = Math.max(0, Math.min(aX2, bX2) - Math.max(aX1, bX1));
  const intersection = interY * interX;
  const areaA = (aY2 - aY1) * (aX2 - aX1);
  const areaB = (bY2 - bY1) * (bX2 - bX1);
  const union = areaA + areaB - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * A pair of shoes (or symmetric items in general) sometimes gets detected
 * as two near-identical, heavily overlapping boxes instead of one — drop
 * any detection that overlaps an earlier one of the same category by more
 * than half its area, keeping the first (usually the larger, more central
 * one the model found first).
 */
function dedupeOverlapping(detections: GarmentDetection[]): GarmentDetection[] {
  const kept: GarmentDetection[] = [];
  for (const item of detections) {
    const isDuplicate = kept.some(
      (existing) => existing.category === item.category && boxOverlap(existing.box, item.box) > 0.5
    );
    if (!isDuplicate) kept.push(item);
  }
  return kept;
}

export interface DetectedBatchItem {
  previewUrl: string;
  category: GarmentCategory;
  title: string;
  color: string;
  pattern: string;
  formality: string;
  season: string;
}

export interface ConfirmedBatchItem {
  blobUrl: string;
  category: GarmentCategory;
  title: string;
  color?: string;
  pattern?: string;
  formality?: string;
  season?: string;
}

export const wardrobeService = {
  /** Uploads a garment photo, auto-tags it, and saves it to the wardrobe. */
  async addItem(rawBuffer: Buffer) {
    const { buffer: fileBuffer, contentType } = await processUploadedImage(rawBuffer);
    const [{ url }, tags] = await Promise.all([
      blobStorage.storeUpload("wardrobe-items", fileBuffer, contentType),
      llmClient.tagGarment(fileBuffer.toString("base64"), contentType),
    ]);

    return wardrobeItemRepository.create({
      blobUrl: url,
      category: tags.category as GarmentCategory,
      title: tags.title,
      color: tags.color,
      pattern: tags.pattern,
      formality: tags.formality,
      season: tags.season,
    });
  },

  /**
   * One photo of a whole flat-lay (or closet rail) of garments — detects
   * and tags every item in one Gemini call, crops each into its own image,
   * and uploads those crops to Blob. Nothing is saved to the wardrobe yet:
   * the caller reviews/edits/excludes this list and posts the final set to
   * confirmBatch, since detection won't be perfect (a pillow, a bag, a
   * misread category) and the user should get to fix that before it's
   * permanent.
   */
  async detectBatch(rawBuffer: Buffer): Promise<DetectedBatchItem[]> {
    const { buffer: fileBuffer, contentType } = await processUploadedImage(rawBuffer);
    const detections = dedupeOverlapping(
      await llmClient.detectWardrobeItems(fileBuffer.toString("base64"), contentType)
    );

    return Promise.all(
      detections.map(async (item) => {
        const crop = await cropDetectedItem(fileBuffer, item.box);
        const { url } = await blobStorage.storeUpload("wardrobe-items", crop.buffer, crop.contentType);
        return {
          previewUrl: url,
          category: item.category as GarmentCategory,
          title: item.title,
          color: item.color,
          pattern: item.pattern,
          formality: item.formality,
          season: item.season,
        };
      })
    );
  },

  /** Saves the user-reviewed set of detected items as real wardrobe entries. */
  confirmBatch(items: ConfirmedBatchItem[]) {
    return Promise.all(
      items.map((item) =>
        wardrobeItemRepository.create({
          blobUrl: item.blobUrl,
          category: item.category,
          title: item.title,
          color: item.color,
          pattern: item.pattern,
          formality: item.formality,
          season: item.season,
        })
      )
    );
  },

  listAll() {
    return wardrobeItemRepository.findAll();
  },

  listByCategory(category: GarmentCategory) {
    return wardrobeItemRepository.findByCategory(category);
  },

  remove(id: string) {
    return wardrobeItemRepository.delete(id);
  },
};

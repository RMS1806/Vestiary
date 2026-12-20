import { GarmentCategory } from "../types/enums";
import { blobStorage } from "../integrations/blobStorage";
import { llmClient } from "../integrations/llmClient";
import { wardrobeItemRepository } from "../repositories/wardrobeItemRepository";
import { processUploadedImage } from "../utils/imageProcessing";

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

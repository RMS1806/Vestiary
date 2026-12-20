import { put } from "@vercel/blob";
import { env } from "../config/env";

export interface StoredBlob {
  url: string;
}

export const blobStorage = {
  /** Store an uploaded file (wardrobe photo, person photo, etc.) and return its public URL. */
  async storeUpload(
    pathPrefix: string,
    fileBuffer: Buffer,
    contentType: string
  ): Promise<StoredBlob> {
    if (!env.blobReadWriteToken) {
      throw new Error("Blob storage isn't wired up yet: set BLOB_READ_WRITE_TOKEN to enable photo uploads.");
    }
    const filename = `${pathPrefix}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const result = await put(filename, fileBuffer, {
      access: "public",
      contentType,
      token: env.blobReadWriteToken,
    });
    return { url: result.url };
  },

  /**
   * Download a Clothsy result image (whose resultUrl expires after ~24h)
   * and re-host it in our own storage so saved outfits stay viewable.
   */
  async persistExternalImage(sourceUrl: string, pathPrefix: string): Promise<StoredBlob> {
    const res = await fetch(sourceUrl);
    if (!res.ok) {
      throw new Error(`Failed to download image from ${sourceUrl}: ${res.status}`);
    }
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    const buffer = Buffer.from(await res.arrayBuffer());
    return blobStorage.storeUpload(pathPrefix, buffer, contentType);
  },
};

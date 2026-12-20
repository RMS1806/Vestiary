import sharp from "sharp";

const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 82;

export interface ProcessedImage {
  buffer: Buffer;
  contentType: string;
}

/**
 * Normalizes an uploaded photo before it ever reaches Blob storage, Gemini,
 * or Clothsy: real phone photos can be 10MB+ at 4000px+, which is both slow
 * to upload/download and well past Clothsy's 4MB cap. Auto-rotates from
 * EXIF, downsizes to a sane display size (never upscales), and re-encodes
 * as JPEG — one consistent, small file everywhere downstream.
 */
export async function processUploadedImage(buffer: Buffer): Promise<ProcessedImage> {
  const resized = await sharp(buffer)
    .rotate() // auto-orient from EXIF, then the pipeline strips metadata
    .resize({ width: MAX_EDGE_PX, height: MAX_EDGE_PX, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  return { buffer: resized, contentType: "image/jpeg" };
}

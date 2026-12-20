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

/**
 * Crops one garment out of a bulk flat-lay photo. `box` is [yMin, xMin,
 * yMax, xMax] normalized to 0-1000 (Gemini's object-detection convention),
 * measured against `buffer` as it actually is — so this must run against
 * the exact same (already-oriented) buffer that was sent for detection, or
 * the box coordinates won't line up. A little padding is added since the
 * model's box is often drawn tight against the fabric's edge.
 */
export async function cropDetectedItem(buffer: Buffer, box: [number, number, number, number]): Promise<ProcessedImage> {
  const image = sharp(buffer);
  const { width, height } = await image.metadata();
  if (!width || !height) {
    throw new Error("Could not read image dimensions to crop a detected item");
  }

  const [yMin, xMin, yMax, xMax] = box;
  const pad = 0.02; // 2% of the full image on each side
  const left = Math.max(0, Math.round(((xMin / 1000) - pad) * width));
  const top = Math.max(0, Math.round(((yMin / 1000) - pad) * height));
  const right = Math.min(width, Math.round(((xMax / 1000) + pad) * width));
  const bottom = Math.min(height, Math.round(((yMax / 1000) + pad) * height));

  const cropped = await sharp(buffer)
    .extract({ left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) })
    .resize({ width: MAX_EDGE_PX, height: MAX_EDGE_PX, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  return { buffer: cropped, contentType: "image/jpeg" };
}

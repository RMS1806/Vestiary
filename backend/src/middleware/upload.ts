import multer from "multer";

// Memory storage: files are held in a Buffer and streamed straight to
// Vercel Blob / Clothsy / the LLM, never written to local disk (which
// wouldn't persist on a serverless host anyway).
// The raw ceiling is generous (real phone photos run 8-15MB+) — every
// upload gets resized/recompressed well under Clothsy's 4MB cap by
// utils/imageProcessing before it reaches Blob, Gemini, or Clothsy.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

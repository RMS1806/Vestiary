import { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { ClothsyApiError } from "../integrations/clothsyClient";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);

  if (err instanceof ClothsyApiError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }

  if (err instanceof MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE" ? "That photo is too large (25MB max)." : err.message;
    return res.status(400).json({ error: message, code: err.code });
  }

  const message = err instanceof Error ? err.message : "Unexpected error";
  res.status(500).json({ error: message });
}

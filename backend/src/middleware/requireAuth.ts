import { NextFunction, Request, Response } from "express";
import { authService } from "../services/authService";

/** Guards every API route but /auth/login: a single shared demo-session token, not real auth. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;

  if (!authService.verifyToken(token)) {
    return res.status(401).json({ error: "Sign in to continue." });
  }

  next();
}

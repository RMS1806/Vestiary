import { Router } from "express";
import { outfitController } from "../controllers/outfitController";
import { asyncHandler } from "../middleware/asyncHandler";

export const outfitRoutes = Router();

// Rendering a specific candidate on demand (shuffle-to-it) isn't scoped to
// a chat id in the URL, so it gets its own top-level resource.
outfitRoutes.post("/candidates/:candidateId/render", asyncHandler(outfitController.renderCandidate));
outfitRoutes.post("/candidates/:candidateId/swap", asyncHandler(outfitController.swapItem));

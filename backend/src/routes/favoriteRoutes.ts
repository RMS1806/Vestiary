import { Router } from "express";
import { favoriteOutfitController } from "../controllers/favoriteOutfitController";
import { asyncHandler } from "../middleware/asyncHandler";

export const favoriteRoutes = Router();

favoriteRoutes.get("/", asyncHandler(favoriteOutfitController.list));
favoriteRoutes.post("/", asyncHandler(favoriteOutfitController.create));
favoriteRoutes.delete("/:id", asyncHandler(favoriteOutfitController.remove));

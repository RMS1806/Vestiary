import { Router } from "express";
import { wardrobeController } from "../controllers/wardrobeController";
import { asyncHandler } from "../middleware/asyncHandler";
import { upload } from "../middleware/upload";

export const wardrobeRoutes = Router();

wardrobeRoutes.post("/", upload.single("file"), asyncHandler(wardrobeController.addItem));
wardrobeRoutes.get("/", asyncHandler(wardrobeController.list));
wardrobeRoutes.delete("/:id", asyncHandler(wardrobeController.remove));

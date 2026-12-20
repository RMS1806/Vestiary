import { Router } from "express";
import { personPhotoController } from "../controllers/personPhotoController";
import { asyncHandler } from "../middleware/asyncHandler";
import { upload } from "../middleware/upload";

export const personPhotoRoutes = Router();

personPhotoRoutes.post("/", upload.single("file"), asyncHandler(personPhotoController.upload));
personPhotoRoutes.get("/", asyncHandler(personPhotoController.list));
personPhotoRoutes.delete("/:id", asyncHandler(personPhotoController.remove));

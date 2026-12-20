import { Router } from "express";
import { chatController } from "../controllers/chatController";
import { outfitController } from "../controllers/outfitController";
import { asyncHandler } from "../middleware/asyncHandler";

export const chatRoutes = Router();

chatRoutes.post("/", asyncHandler(chatController.start));
chatRoutes.get("/", asyncHandler(chatController.list));
chatRoutes.get("/:id", asyncHandler(chatController.get));
chatRoutes.delete("/:id", asyncHandler(chatController.remove));
chatRoutes.post("/:id/messages", asyncHandler(chatController.postMessage));

// "Generate Options" lives under the chat it belongs to.
chatRoutes.post("/:chatId/generate-options", asyncHandler(outfitController.generateOptions));
chatRoutes.post("/:chatId/candidates/:candidateId/apply", asyncHandler(outfitController.apply));
chatRoutes.post("/:chatId/reset-outfit", asyncHandler(outfitController.reset));

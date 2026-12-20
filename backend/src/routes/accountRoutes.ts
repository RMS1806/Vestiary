import { Router } from "express";
import { accountController } from "../controllers/accountController";
import { asyncHandler } from "../middleware/asyncHandler";

export const accountRoutes = Router();

accountRoutes.get("/balance", asyncHandler(accountController.balance));

import { Router } from "express";
import { accountRoutes } from "./accountRoutes";
import { chatRoutes } from "./chatRoutes";
import { outfitRoutes } from "./outfitRoutes";
import { personPhotoRoutes } from "./personPhotoRoutes";
import { wardrobeRoutes } from "./wardrobeRoutes";

export const apiRouter = Router();

apiRouter.use("/person-photos", personPhotoRoutes);
apiRouter.use("/wardrobe-items", wardrobeRoutes);
apiRouter.use("/chats", chatRoutes);
apiRouter.use("/outfits", outfitRoutes);
apiRouter.use("/account", accountRoutes);

import { Request, Response } from "express";
import { favoriteOutfitService } from "../services/favoriteOutfitService";

export const favoriteOutfitController = {
  async list(_req: Request, res: Response) {
    res.json(await favoriteOutfitService.listFavorites());
  },

  async create(req: Request, res: Response) {
    const { candidateId } = req.body as { candidateId?: string };
    if (!candidateId) return res.status(400).json({ error: "candidateId is required" });
    const favorite = await favoriteOutfitService.saveFromCandidate(candidateId);
    res.status(201).json(favorite);
  },

  async remove(req: Request, res: Response) {
    await favoriteOutfitService.deleteFavorite(req.params.id);
    res.status(204).send();
  },
};

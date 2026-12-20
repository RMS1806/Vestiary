import { GarmentCategory } from "../types/enums";
import { Request, Response } from "express";
import { wardrobeService } from "../services/wardrobeService";

export const wardrobeController = {
  async addItem(req: Request, res: Response) {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const item = await wardrobeService.addItem(req.file.buffer);
    res.status(201).json(item);
  },

  async list(req: Request, res: Response) {
    const category = req.query.category as GarmentCategory | undefined;
    const items = category
      ? await wardrobeService.listByCategory(category)
      : await wardrobeService.listAll();
    res.json(items);
  },

  async remove(req: Request, res: Response) {
    await wardrobeService.remove(req.params.id);
    res.status(204).send();
  },

  async detectBatch(req: Request, res: Response) {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const items = await wardrobeService.detectBatch(req.file.buffer);
    res.json(items);
  },

  async confirmBatch(req: Request, res: Response) {
    const items = req.body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "No items to save" });
    }
    const saved = await wardrobeService.confirmBatch(items);
    res.status(201).json(saved);
  },
};

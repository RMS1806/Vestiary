import { Request, Response } from "express";
import { personPhotoService } from "../services/personPhotoService";

export const personPhotoController = {
  async upload(req: Request, res: Response) {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const photo = await personPhotoService.upload(req.file.buffer);
    res.status(201).json(photo);
  },

  async list(_req: Request, res: Response) {
    const photos = await personPhotoService.list();
    res.json(photos);
  },

  async remove(req: Request, res: Response) {
    await personPhotoService.remove(req.params.id);
    res.status(204).send();
  },
};

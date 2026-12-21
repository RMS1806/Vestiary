import { Request, Response } from "express";
import { outfitCandidateService } from "../services/outfitCandidateService";
import { stylingAgentService } from "../services/stylingAgentService";

export const outfitController = {
  /** Called when the user clicks "Generate Options" and has picked a person photo. */
  async generateOptions(req: Request, res: Response) {
    const { personPhotoId } = req.body as { personPhotoId?: string };
    if (!personPhotoId) return res.status(400).json({ error: "personPhotoId is required" });
    const candidates = await stylingAgentService.generateOptions(req.params.chatId, personPhotoId);
    res.status(201).json(candidates);
  },

  /** Called when the user shuffles to a candidate that hasn't been rendered yet. */
  async renderCandidate(req: Request, res: Response) {
    const candidate = await outfitCandidateService.ensureRendered(req.params.candidateId);
    res.json(candidate);
  },

  /** "Swap just one slot": replaces one garment in a candidate and re-renders it. */
  async swapItem(req: Request, res: Response) {
    const { itemId } = req.body as { itemId?: string };
    if (!itemId) return res.status(400).json({ error: "itemId is required" });
    const candidate = await outfitCandidateService.swapItem(req.params.candidateId, itemId);
    res.json(candidate);
  },

  async apply(req: Request, res: Response) {
    const chat = await outfitCandidateService.applyCandidate(
      req.params.chatId,
      req.params.candidateId
    );
    res.json(chat);
  },

  /** "Rethink options": clears the applied outfit and its candidates. */
  async reset(req: Request, res: Response) {
    await stylingAgentService.resetOutfit(req.params.chatId);
    res.status(204).send();
  },
};

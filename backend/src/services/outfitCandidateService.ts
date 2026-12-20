import { CandidateStatus } from "../types/enums";
import { chatRepository } from "../repositories/chatRepository";
import { outfitCandidateRepository } from "../repositories/outfitCandidateRepository";
import { tryOnService } from "./tryOnService";

export const outfitCandidateService = {
  /** Renders a candidate on first view (shuffle-to-it); no-op if already rendered. */
  async ensureRendered(candidateId: string) {
    const candidate = await outfitCandidateRepository.findById(candidateId);
    if (!candidate) throw new Error(`Outfit candidate ${candidateId} not found`);
    if (candidate.status === CandidateStatus.RENDERED) return candidate;

    const chat = await chatRepository.findById(candidate.chatId);
    if (!chat?.personPhotoId) {
      throw new Error(`Chat ${candidate.chatId} has no person photo set`);
    }

    await outfitCandidateRepository.setRenderResult(candidateId, CandidateStatus.RENDERING);
    try {
      const { resultUrl } = await tryOnService.renderOutfit(chat.personPhotoId, candidate.itemIds);
      return outfitCandidateRepository.setRenderResult(candidateId, CandidateStatus.RENDERED, resultUrl);
    } catch (err) {
      // A concurrent render of this same candidate (e.g. a reload + re-flick
      // while the first attempt was still in flight) may have already
      // succeeded; don't clobber that win with this call's own failure.
      const current = await outfitCandidateRepository.findById(candidateId);
      if (current?.status === CandidateStatus.RENDERED) return current;
      await outfitCandidateRepository.setRenderResult(candidateId, CandidateStatus.FAILED);
      throw err;
    }
  },

  /** User picks a candidate as the final answer for this chat. */
  async applyCandidate(chatId: string, candidateId: string) {
    await outfitCandidateService.ensureRendered(candidateId);
    return chatRepository.setAppliedCandidate(chatId, candidateId);
  },
};

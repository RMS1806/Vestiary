import { CandidateStatus, GarmentCategory } from "../types/enums";
import { chatRepository } from "../repositories/chatRepository";
import { outfitCandidateRepository } from "../repositories/outfitCandidateRepository";
import { wardrobeItemRepository } from "../repositories/wardrobeItemRepository";
import { tryOnService } from "./tryOnService";

const SWAP_NOTE_LABEL: Record<GarmentCategory, string> = {
  TOP: "top",
  BOTTOM: "bottom",
  SHOES: "shoes",
};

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

  /**
   * "Swap just one slot": replaces whichever item in the candidate shares
   * `newItemId`'s category, re-renders, and appends a short note to the
   * reasoning so the stylist's explanation doesn't go stale after a manual
   * edit. Reuses pickBestOrder so the two unchanged garments stay cached.
   */
  async swapItem(candidateId: string, newItemId: string) {
    const candidate = await outfitCandidateRepository.findById(candidateId);
    if (!candidate) throw new Error(`Outfit candidate ${candidateId} not found`);

    const chat = await chatRepository.findById(candidate.chatId);
    if (!chat?.personPhotoId) {
      throw new Error(`Chat ${candidate.chatId} has no person photo set`);
    }

    const newItem = await wardrobeItemRepository.findById(newItemId);
    if (!newItem) throw new Error(`Wardrobe item ${newItemId} not found`);

    const currentItems = await wardrobeItemRepository.findByIds(candidate.itemIds);
    const categoryById = new Map(currentItems.map((item) => [item.id, item.category]));
    const replacedId = candidate.itemIds.find(
      (id) => categoryById.get(id) === newItem.category
    );
    if (!replacedId) {
      throw new Error(`Candidate ${candidateId} has no ${newItem.category} item to swap`);
    }

    const nextItemIds = candidate.itemIds.map((id) => (id === replacedId ? newItem.id : id));
    const orderedItemIds = await tryOnService.pickBestOrder(chat.personPhotoId, nextItemIds);

    const note = `You swapped in the ${newItem.title} for the ${SWAP_NOTE_LABEL[newItem.category as GarmentCategory]}.`;
    const reasoning = candidate.reasoning ? `${candidate.reasoning} ${note}` : note;

    await outfitCandidateRepository.replaceItems(candidateId, orderedItemIds, reasoning);
    try {
      const { resultUrl } = await tryOnService.renderOutfit(chat.personPhotoId, orderedItemIds);
      return outfitCandidateRepository.setRenderResult(candidateId, CandidateStatus.RENDERED, resultUrl);
    } catch (err) {
      await outfitCandidateRepository.setRenderResult(candidateId, CandidateStatus.FAILED);
      throw err;
    }
  },

  /** User picks a candidate as the final answer for this chat. */
  async applyCandidate(chatId: string, candidateId: string) {
    const candidate = await outfitCandidateService.ensureRendered(candidateId);
    await wardrobeItemRepository.markWorn(candidate.itemIds);
    return chatRepository.setAppliedCandidate(chatId, candidateId);
  },
};

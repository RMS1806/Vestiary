import { outfitCandidateRepository } from "../repositories/outfitCandidateRepository";
import { favoriteOutfitRepository } from "../repositories/favoriteOutfitRepository";

export const favoriteOutfitService = {
  listFavorites() {
    return favoriteOutfitRepository.findAll();
  },

  /** Snapshots a rendered candidate into the lookbook, independent of its chat. */
  async saveFromCandidate(candidateId: string) {
    const candidate = await outfitCandidateRepository.findById(candidateId);
    if (!candidate) throw new Error(`Outfit candidate ${candidateId} not found`);
    if (candidate.status !== "RENDERED" || !candidate.renderedUrl) {
      throw new Error("Only a rendered outfit can be saved to the lookbook");
    }
    return favoriteOutfitRepository.create({
      itemIds: candidate.itemIds,
      reasoning: candidate.reasoning,
      renderedUrl: candidate.renderedUrl,
    });
  },

  deleteFavorite(id: string) {
    return favoriteOutfitRepository.delete(id);
  },
};

import { ChatRole, ChatStatus } from "../types/enums";
import { llmClient, ChatTurn, WardrobeItemSummary } from "../integrations/llmClient";
import { chatRepository } from "../repositories/chatRepository";
import { outfitCandidateRepository } from "../repositories/outfitCandidateRepository";
import { wardrobeItemRepository } from "../repositories/wardrobeItemRepository";
import { outfitCandidateService } from "./outfitCandidateService";
import { tryOnService } from "./tryOnService";

function toTurns(messages: { role: string; content: string }[]): ChatTurn[] {
  return messages.map((m) => ({
    role: m.role === "USER" ? "user" : "assistant",
    content: m.content,
  }));
}

// Only a tiebreak, never an override: if two garments are shared across
// the same number of candidates (including the common case of neither
// being shared at all), this decides which renders first. It has to be
// based on the garment's role rather than its random id — a top paired
// with two different bottoms needs to land in the same chain position
// both times, or the two renders won't share a prefix at all. Whatever is
// actually shared more (per the frequency count below) still wins over
// this regardless of category.
const CATEGORY_TIEBREAK_RANK: Record<string, number> = { TOP: 0, BOTTOM: 1, SHOES: 2 };

/**
 * The first time a set of garments is chained, whichever order it's
 * rendered in is the only order their prefixes ever get cached under — so
 * if garment X happens to render right after the one garment that varies
 * between candidates, X is stuck coupled to that one variant forever.
 * Sorting each candidate's items by how many *other* candidates in this
 * same batch also use that exact item puts the garments candidates have
 * in common first and whatever's unique to each one last — so the shared
 * part renders once and only the differing item costs a fresh credit,
 * whichever slot (top, bottom, shoes) it's in.
 */
function orderByBatchSharing(
  itemIds: string[],
  frequency: Map<string, number>,
  categoryById: Map<string, string>
): string[] {
  return [...itemIds].sort((a, b) => {
    const freqDiff = (frequency.get(b) ?? 0) - (frequency.get(a) ?? 0);
    if (freqDiff !== 0) return freqDiff;
    const rankA = CATEGORY_TIEBREAK_RANK[categoryById.get(a) ?? ""] ?? 99;
    const rankB = CATEGORY_TIEBREAK_RANK[categoryById.get(b) ?? ""] ?? 99;
    return rankA - rankB;
  });
}

export const stylingAgentService = {
  startChat() {
    return chatRepository.create();
  },

  listChats() {
    return chatRepository.findAll();
  },

  getChat(chatId: string) {
    return chatRepository.findById(chatId);
  },

  deleteChat(chatId: string) {
    return chatRepository.delete(chatId);
  },

  /** "Rethink options": clears the current batch so Generate Options shows the photo picker fresh. */
  async resetOutfit(chatId: string) {
    await chatRepository.setAppliedCandidate(chatId, null);
    await outfitCandidateRepository.deleteByChatId(chatId);
  },

  /**
   * Posts a user message and returns both new message rows plus the
   * readiness signal, so the caller can append to its own chat state
   * instead of re-fetching the whole chat on every turn.
   */
  async postMessage(chatId: string, userContent: string) {
    const userMessage = await chatRepository.addMessage(chatId, ChatRole.USER, userContent);
    const chat = await chatRepository.findById(chatId);
    if (!chat) throw new Error(`Chat ${chatId} not found`);

    const { reply, ready } = await llmClient.continueStylingChat(toTurns(chat.messages));
    const assistantMessage = await chatRepository.addMessage(chatId, ChatRole.ASSISTANT, reply);
    if (ready) await chatRepository.setReadyForOptions(chatId, true);
    return { userMessage, assistantMessage, ready };
  },

  /**
   * Called from "Generate Options": attaches the chosen person photo, asks
   * the agent for up to 3 outfit candidates, titles the chat, and eagerly
   * renders every candidate before returning — the loading screen covers
   * all of it, so by the time the user lands on the page every option is
   * already flickable with no further wait. Candidates are created and
   * rendered one at a time, in order, so each one's render chain can be
   * reordered (via tryOnService.pickBestOrder) to reuse whatever the
   * previous candidates already cached — that's what lets a candidate
   * that only swaps one garment cost exactly one new credit, regardless
   * of which slot (top, bottom, shoes) that garment is in. Replaces any
   * previous batch — this is also how "Rethink options" regenerates
   * against the current wardrobe.
   */
  async generateOptions(chatId: string, personPhotoId: string) {
    await chatRepository.setPersonPhoto(chatId, personPhotoId);
    await chatRepository.setReadyForOptions(chatId, true);
    await chatRepository.setAppliedCandidate(chatId, null);
    await outfitCandidateRepository.deleteByChatId(chatId);
    const chat = await chatRepository.findById(chatId);
    if (!chat) throw new Error(`Chat ${chatId} not found`);

    const allWardrobe = await wardrobeItemRepository.findAll();
    // An item that's failed to render this many times is almost certainly a
    // Clothsy-side content rejection (e.g. it can't be isolated against its
    // background), not a fluke — stop recommending it instead of spending
    // another render finding that out again.
    const wardrobe = allWardrobe.filter((item) => item.renderFailureCount < 2);
    // Whichever items share the wardrobe's single latest lastWornAt were
    // stamped together by the same apply — i.e. the outfit just worn.
    const lastWornTimestamps = wardrobe
      .map((item) => item.lastWornAt?.getTime())
      .filter((t): t is number => t != null);
    const mostRecentWornAt = lastWornTimestamps.length > 0 ? Math.max(...lastWornTimestamps) : null;
    const wardrobeSummaries: WardrobeItemSummary[] = wardrobe.map((item) => ({
      id: item.id,
      category: item.category as WardrobeItemSummary["category"],
      title: item.title,
      color: item.color,
      pattern: item.pattern,
      formality: item.formality,
      season: item.season,
      recentlyWorn: mostRecentWornAt != null && item.lastWornAt?.getTime() === mostRecentWornAt,
    }));
    const drafts = await llmClient.generateOutfitCandidates(toTurns(chat.messages), wardrobeSummaries);

    const title = await llmClient.summarizeChatTitle(toTurns(chat.messages));
    await chatRepository.setTitleAndStatus(chatId, title, ChatStatus.COMPLETED);

    const categoryById = new Map(wardrobe.map((item) => [item.id, item.category]));
    const itemFrequency = new Map<string, number>();
    for (const draft of drafts) {
      for (const itemId of draft.itemIds) {
        itemFrequency.set(itemId, (itemFrequency.get(itemId) ?? 0) + 1);
      }
    }

    for (const draft of drafts.sort((a, b) => a.rank - b.rank)) {
      const sharedFirst = orderByBatchSharing(draft.itemIds, itemFrequency, categoryById);
      const itemIds = await tryOnService.pickBestOrder(personPhotoId, sharedFirst);
      const candidate = await outfitCandidateRepository.create({
        chatId,
        rank: draft.rank,
        itemIds,
        reasoning: draft.reasoning,
      });
      try {
        await outfitCandidateService.ensureRendered(candidate.id);
      } catch (err) {
        // Already recorded as FAILED by ensureRendered; don't let one bad
        // garment stop the rest of the batch from rendering.
        console.error(`Candidate ${candidate.id} failed to render:`, err);
      }
    }

    return outfitCandidateRepository.findByChatId(chatId);
  },
};

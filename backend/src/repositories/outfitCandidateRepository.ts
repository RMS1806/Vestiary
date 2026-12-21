import type { CandidateStatus } from "../types/enums";
import { prisma } from "../integrations/prismaClient";

export interface CreateCandidateInput {
  chatId: string;
  rank: number;
  itemIds: string[];
  reasoning?: string;
}

function toDTO<T extends { itemIdsJson: string }>(row: T) {
  const { itemIdsJson, ...rest } = row;
  return { ...rest, itemIds: JSON.parse(itemIdsJson) as string[] };
}

export const outfitCandidateRepository = {
  async create({ itemIds, ...input }: CreateCandidateInput) {
    const row = await prisma.outfitCandidate.create({
      data: { ...input, itemIdsJson: JSON.stringify(itemIds) },
    });
    return toDTO(row);
  },

  async findById(id: string) {
    const row = await prisma.outfitCandidate.findUnique({ where: { id } });
    return row ? toDTO(row) : null;
  },

  async findByChatId(chatId: string) {
    const rows = await prisma.outfitCandidate.findMany({
      where: { chatId },
      orderBy: { rank: "asc" },
    });
    return rows.map(toDTO);
  },

  async setRenderResult(id: string, status: CandidateStatus, renderedUrl?: string) {
    const row = await prisma.outfitCandidate.update({
      where: { id },
      data: { status, renderedUrl },
    });
    return toDTO(row);
  },

  /** A manual single-slot swap: new garments, a note on what changed, and back to RENDERING until the fresh render lands. */
  async replaceItems(id: string, itemIds: string[], reasoning: string | null) {
    const row = await prisma.outfitCandidate.update({
      where: { id },
      data: {
        itemIdsJson: JSON.stringify(itemIds),
        reasoning,
        status: "RENDERING",
        renderedUrl: null,
      },
    });
    return toDTO(row);
  },

  deleteByChatId(chatId: string) {
    return prisma.outfitCandidate.deleteMany({ where: { chatId } });
  },
};

import { prisma } from "../integrations/prismaClient";

export interface CreateFavoriteInput {
  itemIds: string[];
  reasoning?: string | null;
  renderedUrl: string;
}

function toDTO<T extends { itemIdsJson: string }>(row: T) {
  const { itemIdsJson, ...rest } = row;
  return { ...rest, itemIds: JSON.parse(itemIdsJson) as string[] };
}

export const favoriteOutfitRepository = {
  async create({ itemIds, ...input }: CreateFavoriteInput) {
    const row = await prisma.favoriteOutfit.create({
      data: { ...input, itemIdsJson: JSON.stringify(itemIds) },
    });
    return toDTO(row);
  },

  async findAll() {
    const rows = await prisma.favoriteOutfit.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map(toDTO);
  },

  delete(id: string) {
    return prisma.favoriteOutfit.delete({ where: { id } });
  },
};

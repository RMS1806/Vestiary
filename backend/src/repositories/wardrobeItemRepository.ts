import { GarmentCategory } from "../types/enums";
import { prisma } from "../integrations/prismaClient";

export interface CreateWardrobeItemInput {
  blobUrl: string;
  category: GarmentCategory;
  title: string;
  color?: string;
  pattern?: string;
  formality?: string;
  season?: string;
}

export const wardrobeItemRepository = {
  create(input: CreateWardrobeItemInput) {
    return prisma.wardrobeItem.create({ data: input });
  },

  findAll() {
    return prisma.wardrobeItem.findMany({ orderBy: { createdAt: "desc" } });
  },

  findByCategory(category: GarmentCategory) {
    return prisma.wardrobeItem.findMany({
      where: { category },
      orderBy: { createdAt: "desc" },
    });
  },

  findByIds(ids: string[]) {
    return prisma.wardrobeItem.findMany({ where: { id: { in: ids } } });
  },

  findById(id: string) {
    return prisma.wardrobeItem.findUnique({ where: { id } });
  },

  incrementFailureCount(id: string) {
    return prisma.wardrobeItem.update({
      where: { id },
      data: { renderFailureCount: { increment: 1 } },
    });
  },

  /** Stamps every item in a just-applied outfit with the same "worn now" timestamp. */
  markWorn(ids: string[]) {
    return prisma.wardrobeItem.updateMany({
      where: { id: { in: ids } },
      data: { lastWornAt: new Date() },
    });
  },

  delete(id: string) {
    return prisma.wardrobeItem.delete({ where: { id } });
  },
};

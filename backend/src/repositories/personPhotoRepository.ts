import { prisma } from "../integrations/prismaClient";

export const personPhotoRepository = {
  create(blobUrl: string) {
    return prisma.personPhoto.create({ data: { blobUrl } });
  },

  findAll() {
    return prisma.personPhoto.findMany({ orderBy: { createdAt: "desc" } });
  },

  findById(id: string) {
    return prisma.personPhoto.findUnique({ where: { id } });
  },

  delete(id: string) {
    return prisma.personPhoto.delete({ where: { id } });
  },
};

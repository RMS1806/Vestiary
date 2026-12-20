import { ChatRole, ChatStatus } from "../types/enums";
import { prisma } from "../integrations/prismaClient";

export const chatRepository = {
  create() {
    return prisma.chat.create({ data: {} });
  },

  async findById(id: string) {
    const chat = await prisma.chat.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" } }, candidates: true },
    });
    if (!chat) return chat;
    // Candidates come back from this nested include as raw Prisma rows (itemIdsJson,
    // not itemIds): parse them the same way outfitCandidateRepository's own reads do.
    return {
      ...chat,
      candidates: chat.candidates.map(({ itemIdsJson, ...candidate }) => ({
        ...candidate,
        itemIds: JSON.parse(itemIdsJson) as string[],
      })),
    };
  },

  findAll() {
    return prisma.chat.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, status: true, createdAt: true, updatedAt: true },
    });
  },

  addMessage(chatId: string, role: ChatRole, content: string) {
    return prisma.chatMessage.create({ data: { chatId, role, content } });
  },

  setPersonPhoto(chatId: string, personPhotoId: string) {
    return prisma.chat.update({ where: { id: chatId }, data: { personPhotoId } });
  },

  setTitleAndStatus(chatId: string, title: string, status: ChatStatus) {
    return prisma.chat.update({ where: { id: chatId }, data: { title, status } });
  },

  setAppliedCandidate(chatId: string, candidateId: string | null) {
    return prisma.chat.update({
      where: { id: chatId },
      data: { appliedCandidateId: candidateId },
    });
  },

  setReadyForOptions(chatId: string, ready: boolean) {
    return prisma.chat.update({ where: { id: chatId }, data: { readyForOptions: ready } });
  },

  delete(chatId: string) {
    return prisma.chat.delete({ where: { id: chatId } });
  },
};

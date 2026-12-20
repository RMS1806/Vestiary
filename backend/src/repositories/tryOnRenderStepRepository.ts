import { prisma } from "../integrations/prismaClient";

export const tryOnRenderStepRepository = {
  findByCacheKey(cacheKey: string) {
    return prisma.tryOnRenderStep.findUnique({ where: { cacheKey } });
  },

  /**
   * Upsert, not create: two requests can race to render the same step (a
   * reload + re-flick while the first render is still in flight server-side).
   * On conflict, keep whichever row landed first instead of throwing on the
   * unique `cacheKey` constraint.
   */
  create(cacheKey: string, resultUrl: string, creditsSpent: number) {
    return prisma.tryOnRenderStep.upsert({
      where: { cacheKey },
      update: {},
      create: { cacheKey, resultUrl, creditsSpent },
    });
  },
};

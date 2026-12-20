import { PrismaClient } from "@prisma/client";

// Single shared Prisma instance. Repositories import this, never
// instantiate their own client.
export const prisma = new PrismaClient();

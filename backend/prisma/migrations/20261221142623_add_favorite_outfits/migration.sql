-- CreateTable
CREATE TABLE "favorite_outfits" (
    "id" TEXT NOT NULL,
    "itemIdsJson" TEXT NOT NULL,
    "reasoning" TEXT,
    "renderedUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_outfits_pkey" PRIMARY KEY ("id")
);

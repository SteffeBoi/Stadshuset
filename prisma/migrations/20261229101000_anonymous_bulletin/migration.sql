-- CreateTable
CREATE TABLE "BulletinPost" (
    "id" TEXT NOT NULL,
    "body" VARCHAR(1000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BulletinPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnonymousPostRateLimit" (
    "ipHash" CHAR(64) NOT NULL,
    "nextAllowedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnonymousPostRateLimit_pkey" PRIMARY KEY ("ipHash")
);

-- CreateIndex
CREATE INDEX "BulletinPost_createdAt_idx" ON "BulletinPost"("createdAt");

-- CreateIndex
CREATE INDEX "AnonymousPostRateLimit_nextAllowedAt_idx" ON "AnonymousPostRateLimit"("nextAllowedAt");

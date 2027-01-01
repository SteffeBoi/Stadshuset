ALTER TABLE "User"
ADD COLUMN "commentBlocked" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "NewsLike" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsLike_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NewsLike_articleId_userId_key" ON "NewsLike"("articleId", "userId");
CREATE INDEX "NewsLike_articleId_createdAt_idx" ON "NewsLike"("articleId", "createdAt");
CREATE INDEX "NewsLike_userId_idx" ON "NewsLike"("userId");

ALTER TABLE "NewsLike"
ADD CONSTRAINT "NewsLike_articleId_fkey"
FOREIGN KEY ("articleId") REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NewsLike"
ADD CONSTRAINT "NewsLike_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "NewsComment" (
    "id" TEXT NOT NOT NULL,
    "articleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "body" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editedAt" TIMESTAMP(3),
    CONSTRAINT "NewsComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "NewsComment_articleId_createdAt_idx" ON "NewsComment"("articleId", "createdAt");
CREATE INDEX "NewsComment_parentId_createdAt_idx" ON "NewsComment"("parentId", "createdAt");
CREATE INDEX "NewsComment_userId_idx" ON "NewsComment"("userId");

ALTER TABLE "NewsComment"
ADD CONSTRAINT "NewsComment_articleId_fkey"
FOREIGN KEY ("articleId") REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NewsComment"
ADD CONSTRAINT "NewsComment_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NewsComment"
ADD CONSTRAINT "NewsComment_parentId_fkey"
FOREIGN KEY ("parentId") REFERENCES "NewsComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

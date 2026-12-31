CREATE TABLE "NewsArticle" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "excerpt" VARCHAR(320) NOT NULL,
    "body" TEXT NOT NULL,
    "authorName" VARCHAR(80) NOT NULL,
    "coverImageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsArticle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "NewsArticle_createdAt_idx" ON "NewsArticle"("createdAt");

CREATE TABLE "NewsImage" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "contentType" VARCHAR(32) NOT NULL,
    "altText" VARCHAR(240) NOT NULL,

    CONSTRAINT "NewsImage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "NewsImage_articleId_fkey" FOREIGN KEY ("articleId")
        REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "NewsImage_articleId_idx" ON "NewsImage"("articleId");

CREATE UNIQUE INDEX "NewsArticle_coverImageId_key" ON "NewsArticle"("coverImageId");

ALTER TABLE "NewsArticle"
ADD CONSTRAINT "NewsArticle_coverImageId_fkey" FOREIGN KEY ("coverImageId")
REFERENCES "NewsImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "NewsArticle"
ADD COLUMN "authorUserId" TEXT,
ADD COLUMN "editedAt" TIMESTAMP(3),
ADD COLUMN "editedByName" VARCHAR(80);

UPDATE "NewsArticle" AS article
SET "authorUserId" = "User"."id"
FROM "User"
WHERE article."authorName" = "User"."displayName";

UPDATE "NewsArticle"
SET "createdAt" = (
    (DATE("createdAt") + TIME '23:32') AT TIME ZONE 'Europe/Stockholm'
) AT TIME ZONE 'UTC'
WHERE "createdAt"::time = TIME '00:00';

CREATE INDEX "NewsArticle_authorUserId_idx" ON "NewsArticle"("authorUserId");

ALTER TABLE "NewsArticle"
ADD CONSTRAINT "NewsArticle_authorUserId_fkey"
FOREIGN KEY ("authorUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

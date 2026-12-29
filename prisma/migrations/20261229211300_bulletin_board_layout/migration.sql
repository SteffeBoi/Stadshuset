-- CreateEnum
CREATE TYPE "BulletinColor" AS ENUM ('PINK', 'YELLOW', 'GREEN', 'BLUE', 'RED');

-- AlterTable
ALTER TABLE "BulletinPost"
ADD COLUMN "color" "BulletinColor" NOT NULL DEFAULT 'YELLOW',
ADD COLUMN "position" INTEGER;

-- Assign existing posts to the first 30 board positions.
WITH ranked_posts AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (ORDER BY "createdAt" DESC, "id" DESC) - 1 AS "position"
    FROM "BulletinPost"
)
UPDATE "BulletinPost" AS post
SET "position" = ranked_posts."position"
FROM ranked_posts
WHERE post."id" = ranked_posts."id"
  AND ranked_posts."position" < 30;

-- CreateIndex
CREATE UNIQUE INDEX "BulletinPost_position_key" ON "BulletinPost"("position");

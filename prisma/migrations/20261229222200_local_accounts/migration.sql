-- CreateEnum
CREATE TYPE "CharacterClass" AS ENUM (
    'WARRIOR',
    'PALADIN',
    'HUNTER',
    'ROGUE',
    'PRIEST',
    'SHAMAN',
    'MAGE',
    'WARLOCK',
    'MONK',
    'DRUID',
    'DEMON_HUNTER',
    'DEATH_KNIGHT',
    'EVOKER'
);

CREATE TYPE "NewUserRole" AS ENUM (
    'GOD',
    'MAYOR',
    'VICE_MAYOR',
    'OFFICER',
    'MEMBER',
    'COMMONER'
);

-- AlterTable
ALTER TABLE "User"
ADD COLUMN "username" TEXT,
ADD COLUMN "displayName" TEXT,
ADD COLUMN "displayNameKey" TEXT,
ADD COLUMN "passwordHash" TEXT,
ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "bio" TEXT,
ADD COLUMN "avatarData" BYTEA,
ADD COLUMN "avatarContentType" VARCHAR(32);

-- Backfill legacy rows with disabled local-login credentials and unique names.
UPDATE "User"
SET
    "username" = 'legacy-' || "id",
    "displayName" = 'Legacy ' || "id",
    "displayNameKey" = LOWER('Legacy ' || "id");

ALTER TABLE "User"
ALTER COLUMN "username" SET NOT NULL,
ALTER COLUMN "displayName" SET NOT NULL,
ALTER COLUMN "displayNameKey" SET NOT NULL;

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User"
ALTER COLUMN "role" TYPE "NewUserRole"
USING (
    CASE "role"::TEXT
        WHEN 'MEMBER' THEN 'MEMBER'
        WHEN 'OFFICER' THEN 'OFFICER'
        WHEN 'ADMIN' THEN 'OFFICER'
        ELSE 'COMMONER'
    END
)::"NewUserRole";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'COMMONER';
DROP TYPE "UserRole";
ALTER TYPE "NewUserRole" RENAME TO "UserRole";

-- CreateTable
CREATE TABLE "LoginSession" (
    "id" TEXT NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Character" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" VARCHAR(48) NOT NULL,
    "class" "CharacterClass" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PasswordResetRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "PasswordResetRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AccountRateLimit" (
    "keyHash" CHAR(64) NOT NULL,
    "windowStartedAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL,

    CONSTRAINT "AccountRateLimit_pkey" PRIMARY KEY ("keyHash")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_displayNameKey_key" ON "User"("displayNameKey");
CREATE UNIQUE INDEX "LoginSession_tokenHash_key" ON "LoginSession"("tokenHash");
CREATE INDEX "LoginSession_userId_idx" ON "LoginSession"("userId");
CREATE INDEX "LoginSession_expiresAt_idx" ON "LoginSession"("expiresAt");
CREATE UNIQUE INDEX "Character_userId_name_key" ON "Character"("userId", "name");
CREATE INDEX "Character_userId_idx" ON "Character"("userId");
CREATE UNIQUE INDEX "PasswordResetRequest_userId_key" ON "PasswordResetRequest"("userId");
CREATE INDEX "PasswordResetRequest_resolvedAt_requestedAt_idx" ON "PasswordResetRequest"("resolvedAt", "requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_god_role_key" ON "User"("role") WHERE "role" = 'GOD';
CREATE UNIQUE INDEX "User_mayor_role_key" ON "User"("role") WHERE "role" = 'MAYOR';

-- AddForeignKey
ALTER TABLE "LoginSession" ADD CONSTRAINT "LoginSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Character" ADD CONSTRAINT "Character_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PasswordResetRequest" ADD CONSTRAINT "PasswordResetRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

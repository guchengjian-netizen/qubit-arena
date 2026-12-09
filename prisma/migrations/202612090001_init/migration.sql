CREATE TYPE "CompetitionStatus" AS ENUM ('DRAFT','PUBLISHED','REGISTRATION_OPEN','IN_PROGRESS','JUDGING','COMPLETED','CANCELLED','ARCHIVED');
CREATE TYPE "CompetitionVisibility" AS ENUM ('PUBLIC','UNLISTED','PRIVATE');
CREATE TYPE "MembershipRole" AS ENUM ('OWNER','ADMIN','OPERATOR','JUDGE','REVIEWER');
CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Competition" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Shanghai',
  "status" "CompetitionStatus" NOT NULL DEFAULT 'DRAFT',
  "visibility" "CompetitionVisibility" NOT NULL DEFAULT 'PUBLIC',
  "ownerId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "Competition_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CompetitionMembership" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "MembershipRole" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CompetitionMembership_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CompetitionStage" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "sortOrder" INTEGER NOT NULL,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "config" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "CompetitionStage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Competition_slug_key" ON "Competition"("slug");
CREATE INDEX "Competition_status_visibility_createdAt_idx" ON "Competition"("status","visibility","createdAt");
CREATE UNIQUE INDEX "CompetitionMembership_competitionId_userId_key" ON "CompetitionMembership"("competitionId","userId");
CREATE UNIQUE INDEX "CompetitionStage_competitionId_sortOrder_key" ON "CompetitionStage"("competitionId","sortOrder");
CREATE INDEX "CompetitionStage_competitionId_startsAt_idx" ON "CompetitionStage"("competitionId","startsAt");
ALTER TABLE "Competition" ADD CONSTRAINT "Competition_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CompetitionMembership" ADD CONSTRAINT "CompetitionMembership_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompetitionMembership" ADD CONSTRAINT "CompetitionMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompetitionStage" ADD CONSTRAINT "CompetitionStage_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CompetitionResult" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "publishedByUserId" TEXT NOT NULL,
  "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CompetitionResult_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CompetitionResult_competitionId_version_key" ON "CompetitionResult"("competitionId","version");
CREATE INDEX "CompetitionResult_competitionId_publishedAt_idx" ON "CompetitionResult"("competitionId","publishedAt");
ALTER TABLE "CompetitionResult" ADD CONSTRAINT "CompetitionResult_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompetitionResult" ADD CONSTRAINT "CompetitionResult_publishedByUserId_fkey" FOREIGN KEY ("publishedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

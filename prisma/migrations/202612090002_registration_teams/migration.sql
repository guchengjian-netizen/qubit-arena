CREATE TYPE "ParticipationMode" AS ENUM ('INDIVIDUAL','TEAM','BOTH');
CREATE TYPE "RegistrationStatus" AS ENUM ('SUBMITTED','APPROVED','REJECTED','WITHDRAWN');
CREATE TYPE "TeamStatus" AS ENUM ('ACTIVE','DISBANDED');
CREATE TYPE "TeamMemberRole" AS ENUM ('CAPTAIN','MEMBER');
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING','ACCEPTED','DECLINED','REVOKED','EXPIRED');
ALTER TABLE "Competition" ADD COLUMN "participationMode" "ParticipationMode" NOT NULL DEFAULT 'BOTH';
ALTER TABLE "Competition" ADD COLUMN "teamMinSize" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Competition" ADD COLUMN "teamMaxSize" INTEGER NOT NULL DEFAULT 5;
ALTER TABLE "Competition" ADD COLUMN "registrationCapacity" INTEGER;
ALTER TABLE "Competition" ADD COLUMN "registrationReviewRequired" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "Team" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "normalizedName" TEXT NOT NULL,
  "captainUserId" TEXT NOT NULL,
  "status" "TeamStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TeamMember" (
  "id" TEXT NOT NULL,
  "teamId" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "TeamMemberRole" NOT NULL DEFAULT 'MEMBER',
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TeamInvitation" (
  "id" TEXT NOT NULL,
  "teamId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "inviteeEmail" TEXT,
  "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeamInvitation_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Registration" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "userId" TEXT,
  "teamId" TEXT,
  "status" "RegistrationStatus" NOT NULL DEFAULT 'SUBMITTED',
  "answers" JSONB NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Registration_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Registration_exactly_one_subject" CHECK (("userId" IS NOT NULL AND "teamId" IS NULL) OR ("userId" IS NULL AND "teamId" IS NOT NULL))
);
CREATE UNIQUE INDEX "Team_competitionId_id_key" ON "Team"("competitionId","id");
CREATE UNIQUE INDEX "Team_competitionId_normalizedName_key" ON "Team"("competitionId","normalizedName");
CREATE INDEX "Team_competitionId_status_idx" ON "Team"("competitionId","status");
CREATE UNIQUE INDEX "TeamMember_teamId_userId_key" ON "TeamMember"("teamId","userId");
CREATE UNIQUE INDEX "TeamMember_competitionId_userId_key" ON "TeamMember"("competitionId","userId");
CREATE INDEX "TeamMember_teamId_role_idx" ON "TeamMember"("teamId","role");
CREATE UNIQUE INDEX "TeamInvitation_tokenHash_key" ON "TeamInvitation"("tokenHash");
CREATE INDEX "TeamInvitation_teamId_status_idx" ON "TeamInvitation"("teamId","status");
CREATE INDEX "TeamInvitation_inviteeEmail_status_idx" ON "TeamInvitation"("inviteeEmail","status");
CREATE INDEX "Registration_competitionId_status_idx" ON "Registration"("competitionId","status");
CREATE UNIQUE INDEX "Registration_user_active_key" ON "Registration"("competitionId","userId") WHERE "userId" IS NOT NULL AND "status" NOT IN ('WITHDRAWN','REJECTED');
CREATE UNIQUE INDEX "Registration_team_active_key" ON "Registration"("competitionId","teamId") WHERE "teamId" IS NOT NULL AND "status" NOT IN ('WITHDRAWN','REJECTED');
ALTER TABLE "Team" ADD CONSTRAINT "Team_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Team" ADD CONSTRAINT "Team_captainUserId_fkey" FOREIGN KEY ("captainUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_competitionId_fkey" FOREIGN KEY ("teamId","competitionId") REFERENCES "Team"("id","competitionId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamInvitation" ADD CONSTRAINT "TeamInvitation_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_teamId_competitionId_fkey" FOREIGN KEY ("teamId","competitionId") REFERENCES "Team"("id","competitionId") ON DELETE CASCADE ON UPDATE CASCADE;

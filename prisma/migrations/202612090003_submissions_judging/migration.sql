CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT','SUBMITTED','WITHDRAWN');
CREATE TYPE "AssignmentStatus" AS ENUM ('ASSIGNED','COMPLETED');
CREATE TYPE "ReviewStatus" AS ENUM ('DRAFT','SUBMITTED');
CREATE TABLE "Submission" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "stageId" TEXT NOT NULL,
  "teamId" TEXT,
  "participantUserId" TEXT,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL DEFAULT '',
  "content" TEXT NOT NULL DEFAULT '',
  "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
  "version" INTEGER NOT NULL DEFAULT 1,
  "submittedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Submission_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Submission_exactly_one_author" CHECK (("teamId" IS NOT NULL AND "participantUserId" IS NULL) OR ("teamId" IS NULL AND "participantUserId" IS NOT NULL))
);
CREATE TABLE "JudgingRubric" (
  "id" TEXT NOT NULL,
  "competitionId" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "name" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JudgingRubric_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RubricCriterion" (
  "id" TEXT NOT NULL,
  "rubricId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "maxScore" INTEGER NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  CONSTRAINT "RubricCriterion_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RubricCriterion_maxScore_positive" CHECK ("maxScore" > 0)
);
CREATE TABLE "JudgeAssignment" (
  "id" TEXT NOT NULL,
  "submissionId" TEXT NOT NULL,
  "judgeUserId" TEXT NOT NULL,
  "rubricId" TEXT NOT NULL,
  "status" "AssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JudgeAssignment_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Review" (
  "id" TEXT NOT NULL,
  "assignmentId" TEXT NOT NULL,
  "judgeUserId" TEXT NOT NULL,
  "status" "ReviewStatus" NOT NULL DEFAULT 'DRAFT',
  "comments" TEXT NOT NULL DEFAULT '',
  "submittedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ReviewScore" (
  "id" TEXT NOT NULL,
  "reviewId" TEXT NOT NULL,
  "criterionId" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "comment" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "ReviewScore_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Submission_stageId_teamId_key" ON "Submission"("stageId","teamId");
CREATE UNIQUE INDEX "Submission_stageId_participantUserId_key" ON "Submission"("stageId","participantUserId");
CREATE INDEX "Submission_competitionId_status_idx" ON "Submission"("competitionId","status");
CREATE UNIQUE INDEX "JudgingRubric_competitionId_version_key" ON "JudgingRubric"("competitionId","version");
CREATE UNIQUE INDEX "RubricCriterion_rubricId_sortOrder_key" ON "RubricCriterion"("rubricId","sortOrder");
CREATE UNIQUE INDEX "JudgeAssignment_submissionId_judgeUserId_key" ON "JudgeAssignment"("submissionId","judgeUserId");
CREATE INDEX "JudgeAssignment_judgeUserId_status_idx" ON "JudgeAssignment"("judgeUserId","status");
CREATE UNIQUE INDEX "Review_assignmentId_key" ON "Review"("assignmentId");
CREATE UNIQUE INDEX "ReviewScore_reviewId_criterionId_key" ON "ReviewScore"("reviewId","criterionId");
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "CompetitionStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_teamId_competitionId_fkey" FOREIGN KEY ("teamId","competitionId") REFERENCES "Team"("id","competitionId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_participantUserId_fkey" FOREIGN KEY ("participantUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JudgingRubric" ADD CONSTRAINT "JudgingRubric_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RubricCriterion" ADD CONSTRAINT "RubricCriterion_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "JudgingRubric"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JudgeAssignment" ADD CONSTRAINT "JudgeAssignment_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JudgeAssignment" ADD CONSTRAINT "JudgeAssignment_judgeUserId_fkey" FOREIGN KEY ("judgeUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "JudgeAssignment" ADD CONSTRAINT "JudgeAssignment_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "JudgingRubric"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "JudgeAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_judgeUserId_fkey" FOREIGN KEY ("judgeUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReviewScore" ADD CONSTRAINT "ReviewScore_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReviewScore" ADD CONSTRAINT "ReviewScore_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "RubricCriterion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

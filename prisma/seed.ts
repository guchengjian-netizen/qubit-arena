import { PrismaClient, CompetitionStatus, CompetitionVisibility, MembershipRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  if (process.env.SEED_DEMO !== "true") {
    console.log("Demo seed skipped; set SEED_DEMO=true to enable.");
    return;
  }
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password || password.length < 16) {
    throw new Error("SEED_DEMO_PASSWORD must be at least 16 characters.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const owner = await db.user.upsert({
    where: { email: "organizer@qubitarena.local" },
    update: { passwordHash },
    create: { email: "organizer@qubitarena.local", displayName: "Qubit Arena 团队", passwordHash },
  });
  const competition = await db.competition.upsert({
    where: { slug: "quantum-sprint-2026" },
    update: {},
    create: {
      slug: "quantum-sprint-2026",
      title: "量子应用创新挑战赛",
      summary: "用量子思维解决真实世界问题，欢迎学生、开发者与研究者组队参加。",
      description: "从一个问题出发，探索量子计算、算法与应用的更多可能。",
      ownerId: owner.id,
      status: CompetitionStatus.REGISTRATION_OPEN,
      visibility: CompetitionVisibility.PUBLIC,
      publishedAt: new Date(),
      stages: { create: [
        { name: "报名与组队", type: "registration", sortOrder: 0 },
        { name: "初赛作品提交", type: "qualifier", sortOrder: 1 },
        { name: "决赛路演", type: "final", sortOrder: 2 },
      ] },
    },
  });
  await db.competitionMembership.upsert({
    where: { competitionId_userId: { competitionId: competition.id, userId: owner.id } },
    update: {},
    create: { competitionId: competition.id, userId: owner.id, role: MembershipRole.OWNER },
  });
}

main().finally(() => db.$disconnect());

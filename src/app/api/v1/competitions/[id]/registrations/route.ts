import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus, ParticipationMode, RegistrationStatus, TeamMemberRole } from "@prisma/client";

const schema = z.object({ teamId: z.string().optional(), answers: z.record(z.string(), z.unknown()).optional().default({}) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "报名信息格式不正确" } }, { status: 400 });
  const competition = await db.competition.findUnique({ where: { id }, include: { stages: true } });
  if (!competition || ![CompetitionStatus.PUBLISHED, CompetitionStatus.REGISTRATION_OPEN].includes(competition.status)) return NextResponse.json({ error: { code: "NOT_FOUND", message: "赛事暂不可报名" } }, { status: 404 });
  if (!competition.stages.some(s => s.type === "registration")) return NextResponse.json({ error: { code: "INVALID_STATE_TRANSITION", message: "赛事未开放报名" } }, { status: 422 });

  let userSubject: string | null = userId;
  let teamSubject: string | null = null;
  if (parsed.data.teamId) {
    if (competition.participationMode === ParticipationMode.INDIVIDUAL) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "本赛事仅支持个人参赛" } }, { status: 400 });
    const team = await db.team.findUnique({ where: { id: parsed.data.teamId }, include: { members: { where: { userId } } } });
    if (!team || team.competitionId !== id || team.status !== "ACTIVE" || !team.members.some(m => m.role === TeamMemberRole.CAPTAIN)) return NextResponse.json({ error: { code: "FORBIDDEN", message: "仅本赛事队长可提交队伍报名" } }, { status: 403 });
    userSubject = null; teamSubject = team.id;
  } else if (competition.participationMode === ParticipationMode.TEAM) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "本赛事需以队伍报名" } }, { status: 400 });
  }

  try {
    const registration = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Competition" WHERE "id" = ${id} FOR UPDATE`;
      if (competition.registrationCapacity !== null) {
        const count = await tx.registration.count({ where: { competitionId: id, status: { in: [RegistrationStatus.SUBMITTED, RegistrationStatus.APPROVED] } } });
        if (count >= competition.registrationCapacity) throw new Error("CAPACITY_REACHED");
      }
      return tx.registration.create({ data: { competitionId: id, userId: userSubject, teamId: teamSubject, answers: parsed.data.answers, status: competition.registrationReviewRequired ? RegistrationStatus.SUBMITTED : RegistrationStatus.APPROVED } });
    });
    return NextResponse.json({ data: registration }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "CAPACITY_REACHED") return NextResponse.json({ error: { code: "CONFLICT", message: "报名名额已满" } }, { status: 409 });
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return NextResponse.json({ error: { code: "CONFLICT", message: "你或该队伍已报名" } }, { status: 409 });
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "报名暂时失败" } }, { status: 500 });
  }
}

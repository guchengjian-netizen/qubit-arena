import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus, CompetitionVisibility, MembershipRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await db.competition.findMany({
    where: { status: { in: [CompetitionStatus.PUBLISHED, CompetitionStatus.REGISTRATION_OPEN, CompetitionStatus.IN_PROGRESS] }, visibility: CompetitionVisibility.PUBLIC },
    select: { id: true, slug: true, title: true, summary: true, status: true, createdAt: true, stages: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, type: true, startsAt: true, endsAt: true } } },
    orderBy: { createdAt: "desc" }, take: 50,
  });
  return NextResponse.json({ data: items });
}

const createSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(80),
  summary: z.string().max(300).optional().default(""),
});

export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "请检查赛事名称和网址标识" } }, { status: 400 });
  try {
    const competition = await db.$transaction(async tx => {
      const created = await tx.competition.create({ data: { ...parsed.data, ownerId: userId, stages: { create: { name: "报名阶段", type: "registration", sortOrder: 0 } } } });
      await tx.competitionMembership.create({ data: { competitionId: created.id, userId, role: MembershipRole.OWNER } });
      return created;
    });
    return NextResponse.json({ data: competition }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return NextResponse.json({ error: { code: "CONFLICT", message: "该网址标识已被使用" } }, { status: 409 });
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "暂时无法创建赛事" } }, { status: 500 });
  }
}

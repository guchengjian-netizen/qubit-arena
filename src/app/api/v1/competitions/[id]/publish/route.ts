import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus } from "@prisma/client";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const { id } = await params;
  const member = await db.competitionMembership.findUnique({ where: { competitionId_userId: { competitionId: id, userId } }, select: { role: true } });
  if (!member || !["OWNER", "ADMIN"].includes(member.role)) return NextResponse.json({ error: { code: "FORBIDDEN", message: "只有赛事负责人或管理员可以发布" } }, { status: 403 });
  const item = await db.competition.findUnique({ where: { id }, include: { stages: true } });
  if (!item) return NextResponse.json({ error: { code: "NOT_FOUND", message: "赛事不存在" } }, { status: 404 });
  if (item.status !== CompetitionStatus.DRAFT) return NextResponse.json({ error: { code: "INVALID_STATE_TRANSITION", message: "只有草稿赛事可以发布" } }, { status: 422 });
  const fields: Record<string,string> = {};
  if (item.title.trim().length < 3) fields.title = "赛事名称至少 3 个字符";
  if (item.description.trim().length < 20) fields.description = "请补充至少 20 个字符的赛事介绍";
  if (!item.stages.some(stage => stage.type === "registration")) fields.stages = "需要包含报名阶段";
  if (item.stages.length < 2) fields.stages = "至少配置报名阶段和一个比赛阶段";
  if (Object.keys(fields).length) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "赛事信息尚未完整", fields } }, { status: 400 });
  const updated = await db.competition.updateMany({
    where: { id, status: CompetitionStatus.DRAFT },
    data: { status: CompetitionStatus.PUBLISHED, publishedAt: new Date() },
  });
  if (!updated.count) return NextResponse.json({ error: { code: "INVALID_STATE_TRANSITION", message: "赛事状态已变化，请刷新后重试" } }, { status: 409 });
  return NextResponse.json({ data: await db.competition.findUnique({ where: { id } }) });
}

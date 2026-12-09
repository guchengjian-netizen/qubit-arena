import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  summary: z.string().max(300).optional(),
  description: z.string().max(20000).optional(),
  timezone: z.string().min(1).max(80).optional(),
}).strict();

async function canManage(competitionId: string, userId: string) {
  const member = await db.competitionMembership.findUnique({
    where: { competitionId_userId: { competitionId, userId } },
    select: { role: true },
  });
  return member && ["OWNER", "ADMIN", "OPERATOR"].includes(member.role);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const { id } = await params;
  if (!await canManage(id, userId)) return NextResponse.json({ error: { code: "FORBIDDEN", message: "无权管理此赛事" } }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "赛事内容格式不正确" } }, { status: 400 });
  const item = await db.competition.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ data: item });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const { id } = await params;
  if (!await canManage(id, userId)) return NextResponse.json({ error: { code: "FORBIDDEN", message: "无权管理此赛事" } }, { status: 403 });
  const item = await db.competition.findUnique({ where: { id }, include: { stages: { orderBy: { sortOrder: "asc" } } } });
  if (!item) return NextResponse.json({ error: { code: "NOT_FOUND", message: "赛事不存在" } }, { status: 404 });
  return NextResponse.json({ data: item });
}

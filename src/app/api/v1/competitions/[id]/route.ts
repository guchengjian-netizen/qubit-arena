import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { ParticipationMode } from "@prisma/client";

const updateSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  summary: z.string().max(300).optional(),
  description: z.string().max(20000).optional(),
  timezone: z.string().min(1).max(80).optional(),
  participationMode: z.nativeEnum(ParticipationMode).optional(),
  teamMinSize: z.number().int().min(1).max(20).optional(),
  teamMaxSize: z.number().int().min(1).max(20).optional(),
  registrationCapacity: z.number().int().positive().nullable().optional(),
  registrationReviewRequired: z.boolean().optional(),
  registrationStartsAt: z.string().datetime().nullable().optional(),
  registrationEndsAt: z.string().datetime().nullable().optional(),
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
  const { registrationStartsAt, registrationEndsAt, ...data } = parsed.data;
  if (data.teamMinSize && data.teamMaxSize && data.teamMinSize > data.teamMaxSize) return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"队伍人数下限不能高于上限"}},{status:400});
  const current = await db.competition.findUnique({where:{id},include:{stages:{where:{type:"registration"}}}});
  if(!current)return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事不存在"}},{status:404});
  const start=registrationStartsAt===undefined?undefined:(registrationStartsAt?new Date(registrationStartsAt):null);
  const end=registrationEndsAt===undefined?undefined:(registrationEndsAt?new Date(registrationEndsAt):null);
  if(start&&end&&start>=end)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"报名截止时间必须晚于开始时间"}},{status:400});
  const item=await db.$transaction(async tx=>{
    const updated=await tx.competition.update({where:{id},data});
    if(current.stages[0]&&(registrationStartsAt!==undefined||registrationEndsAt!==undefined)){
      await tx.competitionStage.update({where:{id:current.stages[0].id},data:{...(start!==undefined?{startsAt:start}:{}),...(end!==undefined?{endsAt:end}:{})}});
    }
    return updated;
  });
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
